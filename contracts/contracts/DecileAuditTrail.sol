// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./AccessControlManager.sol";

/**
 * @title DecileAuditTrail
 * @dev Kontrak pintar pencatat jejak audit (audit trail) penetapan desil kemiskinan desa.
 * Menjamin bahwa riwayat perubahan status desil bantuan sosial bersifat kekal (immutable),
 * terlindungi dari mutasi sepihak, dan dapat diverifikasi oleh publik tanpa melanggar UU PDP.
 */
contract DecileAuditTrail is ReentrancyGuard {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    AccessControlManager public immutable accessControl;

    struct DecileRecord {
        bytes32 residentHash;     // Pseudonim SHA-256(NIK + Salt)
        bytes32 dataStateHash;    // Hash representasi kanonikal seluruh indikator kemiskinan
        uint8 previousDecile;     // 1-10 (0 jika pendaftaran baru)
        uint8 currentDecile;      // 1-10 (Desil 1: Sangat Miskin s.d. 10: Terkaya)
        uint64 timestamp;         // Waktu block konfirmasi
        address operator;         // Petugas desa pengusul
        address verifier;         // Kepala Desa pengesah Musdes
        string musdesDocHash;     // IPFS CID / Hash dokumen Berita Acara Musdes
        string villageCode;       // Kode Wilayah Desa (Kemendagri)
        uint256 version;          // Nomor urut mutasi data warga ini
    }

    // Penyimpanan data: State terkini & riwayat audit kekal
    mapping(bytes32 => DecileRecord) public latestRecords;
    mapping(bytes32 => DecileRecord[]) private _auditHistory;
    mapping(bytes32 => bool) public isResidentRegistered;

    // Nonce untuk mencegah replay attack pada penandatanganan offline
    mapping(address => uint256) public verifierNonces;

    // Statistik agregat
    uint256 public totalResidentsCount;
    uint256 public totalMutationsCount;

    // Events
    event DecileMutationRecorded(
        bytes32 indexed residentHash,
        bytes32 indexed dataStateHash,
        uint8 previousDecile,
        uint8 indexed currentDecile,
        address operator,
        address verifier,
        uint256 version,
        uint64 timestamp,
        string villageCode
    );

    event DataDiscrepancyFlagged(
        bytes32 indexed residentHash,
        bytes32 claimedStateHash,
        bytes32 onChainStateHash,
        address indexed reporter,
        string notes,
        uint64 timestamp
    );

    error InvalidDecileRange(uint8 decile);
    error UnauthorizedOperator(address caller);
    error UnauthorizedVerifier(address verifier);
    error InvalidSignature();
    error ResidentAlreadyHasIdenticalState();
    error ResidentNotFound();

    constructor(address _accessControlAddress) {
        require(_accessControlAddress != address(0), "Invalid access control address");
        accessControl = AccessControlManager(_accessControlAddress);
    }

    /**
     * @dev Mencatat mutasi desil secara langsung oleh Kepala Desa (Verifier).
     */
    function recordDirectMutation(
        bytes32 residentHash,
        bytes32 dataStateHash,
        uint8 newDecile,
        address operator,
        string calldata musdesDocHash,
        string calldata villageCode
    ) external nonReentrant {
        if (!accessControl.isVerifier(msg.sender)) {
            revert UnauthorizedVerifier(msg.sender);
        }
        if (!accessControl.isOperator(operator)) {
            revert UnauthorizedOperator(operator);
        }

        _executeMutation(
            residentHash,
            dataStateHash,
            newDecile,
            operator,
            msg.sender,
            musdesDocHash,
            villageCode
        );
    }

    /**
     * @dev Mencatat mutasi desil menggunakan Gasless Relayer melalui tanda tangan kriptografi (EIP-712 / ECDSA)
     * Memungkinkan Kepala Desa menandatangani approval di browser tanpa harus membayar gas fee.
     */
    function recordMutationWithSignature(
        bytes32 residentHash,
        bytes32 dataStateHash,
        uint8 newDecile,
        address operator,
        address verifier,
        string calldata musdesDocHash,
        string calldata villageCode,
        bytes calldata signature
    ) external nonReentrant {
        if (!accessControl.isVerifier(verifier)) {
            revert UnauthorizedVerifier(verifier);
        }
        if (!accessControl.isOperator(operator)) {
            revert UnauthorizedOperator(operator);
        }

        // Verifikasi keaslian tanda tangan Kepala Desa
        bytes32 messageHash = keccak256(
            abi.encodePacked(
                residentHash,
                dataStateHash,
                newDecile,
                operator,
                verifier,
                musdesDocHash,
                villageCode,
                verifierNonces[verifier]++,
                block.chainid
            )
        );

        bytes32 ethSignedMessageHash = messageHash.toEthSignedMessageHash();
        address recoveredSigner = ethSignedMessageHash.recover(signature);

        if (recoveredSigner != verifier) {
            revert InvalidSignature();
        }

        _executeMutation(
            residentHash,
            dataStateHash,
            newDecile,
            operator,
            verifier,
            musdesDocHash,
            villageCode
        );
    }

    /**
     * @dev Logika internal eksekusi pembaruan state dan penyimpanan riwayat append-only.
     */
    function _executeMutation(
        bytes32 residentHash,
        bytes32 dataStateHash,
        uint8 newDecile,
        address operator,
        address verifier,
        string calldata musdesDocHash,
        string calldata villageCode
    ) internal {
        if (newDecile < 1 || newDecile > 10) {
            revert InvalidDecileRange(newDecile);
        }

        uint8 prevDecile = 0;
        uint256 currentVer = 1;

        if (isResidentRegistered[residentHash]) {
            DecileRecord storage existing = latestRecords[residentHash];
            if (existing.dataStateHash == dataStateHash && existing.currentDecile == newDecile) {
                revert ResidentAlreadyHasIdenticalState();
            }
            prevDecile = existing.currentDecile;
            currentVer = existing.version + 1;
        } else {
            isResidentRegistered[residentHash] = true;
            totalResidentsCount++;
        }

        DecileRecord memory newRecord = DecileRecord({
            residentHash: residentHash,
            dataStateHash: dataStateHash,
            previousDecile: prevDecile,
            currentDecile: newDecile,
            timestamp: uint64(block.timestamp),
            operator: operator,
            verifier: verifier,
            musdesDocHash: musdesDocHash,
            villageCode: villageCode,
            version: currentVer
        });

        // Simpan ke state terkini dan rekam ke jejak audit kekal
        latestRecords[residentHash] = newRecord;
        _auditHistory[residentHash].push(newRecord);
        totalMutationsCount++;

        emit DecileMutationRecorded(
            residentHash,
            dataStateHash,
            prevDecile,
            newDecile,
            operator,
            verifier,
            currentVer,
            uint64(block.timestamp),
            villageCode
        );
    }

    /**
     * @dev Fungsi publik verifikasi integritas: mencocokkan apakah data lokal off-chain masih otentik.
     * Mengembalikan true jika dataStateHash cocok 100% dengan catatan on-chain.
     */
    function verifyIntegrity(
        bytes32 residentHash,
        bytes32 claimedDataStateHash
    ) external view returns (
        bool isValid,
        uint8 currentDecile,
        uint256 version,
        uint64 lastUpdatedTimestamp,
        address verifier,
        string memory villageCode
    ) {
        if (!isResidentRegistered[residentHash]) {
            return (false, 0, 0, 0, address(0), "");
        }

        DecileRecord storage rec = latestRecords[residentHash];
        bool matches = (rec.dataStateHash == claimedDataStateHash);

        return (
            matches,
            rec.currentDecile,
            rec.version,
            rec.timestamp,
            rec.verifier,
            rec.villageCode
        );
    }

    /**
     * @dev Mengambil seluruh riwayat mutasi seorang warga untuk keperluan audit komparatif.
     */
    function getAuditTrailHistory(bytes32 residentHash) external view returns (DecileRecord[] memory) {
        if (!isResidentRegistered[residentHash]) {
            revert ResidentNotFound();
        }
        return _auditHistory[residentHash];
    }

    /**
     * @dev Jumlah mutasi yang pernah terjadi pada seorang warga.
     */
    function getMutationCount(bytes32 residentHash) external view returns (uint256) {
        return _auditHistory[residentHash].length;
    }

    /**
     * @dev Memungkinkan auditor atau warga melaporkan diskrepansi jika data cetak/lokal tidak sinkron.
     */
    function flagDiscrepancy(
        bytes32 residentHash,
        bytes32 claimedStateHash,
        string calldata notes
    ) external {
        bytes32 onChainHash = latestRecords[residentHash].dataStateHash;
        emit DataDiscrepancyFlagged(
            residentHash,
            claimedStateHash,
            onChainHash,
            msg.sender,
            notes,
            uint64(block.timestamp)
        );
    }
}
