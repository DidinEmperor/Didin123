const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DecileAuditTrail & AccessControl System Tests", function () {
  let accessControl;
  let auditTrail;
  let admin, operator, verifierKades, auditor, unauthorized;

  const sampleResidentHash = ethers.keccak256(ethers.toUtf8Bytes("3507110101900001:SALT_SECRET_XYZ"));
  const sampleDataStateHash1 = ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify({
    dinding: "bambu",
    lantai: "tanah",
    penghasilan: 450000,
    aset: 0
  })));
  const sampleDataStateHash2 = ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify({
    dinding: "tembok_rusak",
    lantai: "semen",
    penghasilan: 750000,
    aset: 1
  })));
  const musdesDocCid = "QmZ4tDuvesekSs4qM5ZBKpXiZGun7S2CYtEZRB3DYXkjGx";
  const villageCode = "35.07.11.2001";

  beforeEach(async function () {
    [admin, operator, verifierKades, auditor, unauthorized] = await ethers.getSigners();

    // Deploy AccessControlManager
    const AccessControl = await ethers.getContractFactory("AccessControlManager");
    accessControl = await AccessControl.deploy(admin.address);
    await accessControl.waitForDeployment();

    // Grant Roles
    const OPERATOR_ROLE = await accessControl.OPERATOR_ROLE();
    const VERIFIER_ROLE = await accessControl.VERIFIER_ROLE();
    const AUDITOR_ROLE = await accessControl.AUDITOR_ROLE();

    await accessControl.grantRoleWithMetadata(OPERATOR_ROLE, operator.address, "Operator Desa Sukamaju");
    await accessControl.grantRoleWithMetadata(VERIFIER_ROLE, verifierKades.address, "Kepala Desa Sukamaju");
    await accessControl.grantRoleWithMetadata(AUDITOR_ROLE, auditor.address, "Inspektorat Kabupaten / Dinsos");

    // Deploy DecileAuditTrail
    const AuditTrail = await ethers.getContractFactory("DecileAuditTrail");
    auditTrail = await AuditTrail.deploy(await accessControl.getAddress());
    await auditTrail.waitForDeployment();
  });

  describe("1. Access Control Tests", function () {
    it("Harus mengenali peran Operator dan Verifikator dengan benar", async function () {
      expect(await accessControl.isOperator(operator.address)).to.be.true;
      expect(await accessControl.isVerifier(verifierKades.address)).to.be.true;
      expect(await accessControl.isOperator(unauthorized.address)).to.be.false;
      expect(await accessControl.isVerifier(unauthorized.address)).to.be.false;
    });

    it("Harus menolak perubahan status oleh pihak yang tidak memiliki hak akses", async function () {
      await expect(
        auditTrail.connect(unauthorized).recordDirectMutation(
          sampleResidentHash,
          sampleDataStateHash1,
          1, // Desil 1
          operator.address,
          musdesDocCid,
          villageCode
        )
      ).to.be.revertedWithCustomError(auditTrail, "UnauthorizedVerifier");
    });
  });

  describe("2. Pencatatan Mutasi Desil & Integritas Audit Trail", function () {
    it("Harus berhasil mencatat penetapan desil pertama (Registrasi Baru)", async function () {
      const tx = await auditTrail.connect(verifierKades).recordDirectMutation(
        sampleResidentHash,
        sampleDataStateHash1,
        1, // Desil 1 (Sangat Miskin)
        operator.address,
        musdesDocCid,
        villageCode
      );

      await expect(tx).to.emit(auditTrail, "DecileMutationRecorded")
        .withArgs(
          sampleResidentHash,
          sampleDataStateHash1,
          0, // previousDecile 0 karena warga baru
          1, // currentDecile
          operator.address,
          verifierKades.address,
          1, // Version 1
          (await ethers.provider.getBlock("latest")).timestamp,
          villageCode
        );

      expect(await auditTrail.totalResidentsCount()).to.equal(1n);
      expect(await auditTrail.totalMutationsCount()).to.equal(1n);

      // Verifikasi integritas
      const [isValid, currentDecile, version] = await auditTrail.verifyIntegrity(
        sampleResidentHash,
        sampleDataStateHash1
      );
      expect(isValid).to.be.true;
      expect(currentDecile).to.equal(1);
      expect(version).to.equal(1n);
    });

    it("Harus mendeteksi manipulasi (Tampering) jika hash data lokal tidak cocok", async function () {
      // Rekam data asli: Desil 1
      await auditTrail.connect(verifierKades).recordDirectMutation(
        sampleResidentHash,
        sampleDataStateHash1,
        1,
        operator.address,
        musdesDocCid,
        villageCode
      );

      // Simulasi oknum mengubah data lokal sehingga menghasilkan fake state hash
      const tamperedFakeHash = ethers.keccak256(ethers.toUtf8Bytes("DATA_MANIPULASI_ILEGAL"));

      const [isValid] = await auditTrail.verifyIntegrity(sampleResidentHash, tamperedFakeHash);
      expect(isValid).to.be.false; // Integritas GAGAL! Manipulasi terdeteksi
    });

    it("Harus mempertahankan jejak audit kekal (Append-Only) saat desil dinaikkan", async function () {
      // Mutasi 1: Desil 1
      await auditTrail.connect(verifierKades).recordDirectMutation(
        sampleResidentHash,
        sampleDataStateHash1,
        1,
        operator.address,
        musdesDocCid,
        villageCode
      );

      // Mutasi 2: Kondisi ekonomi membaik pasca pemberdayaan -> Naik ke Desil 3
      await auditTrail.connect(verifierKades).recordDirectMutation(
        sampleResidentHash,
        sampleDataStateHash2,
        3,
        operator.address,
        "QmUpdatedMusdesCid2",
        villageCode
      );

      const history = await auditTrail.getAuditTrailHistory(sampleResidentHash);
      expect(history.length).to.equal(2);

      // Cek record pertama
      expect(history[0].previousDecile).to.equal(0);
      expect(history[0].currentDecile).to.equal(1);
      expect(history[0].version).to.equal(1n);

      // Cek record kedua
      expect(history[1].previousDecile).to.equal(1);
      expect(history[1].currentDecile).to.equal(3);
      expect(history[1].version).to.equal(2n);
    });
  });

  describe("3. Mekanisme Gasless Relayer dengan Tanda Tangan Kriptografi (ECDSA)", function () {
    it("Harus memverifikasi tanda tangan digital Kades dan merekam mutasi secara gasless", async function () {
      const newDecile = 2;
      const nonce = await auditTrail.verifierNonces(verifierKades.address);
      const network = await ethers.provider.getNetwork();
      const chainId = network.chainId;

      // Bentuk pesan hash sesuai logika kontrak
      const messageHash = ethers.solidityPackedKeccak256(
        ["bytes32", "bytes32", "uint8", "address", "address", "string", "string", "uint256", "uint256"],
        [
          sampleResidentHash,
          sampleDataStateHash1,
          newDecile,
          operator.address,
          verifierKades.address,
          musdesDocCid,
          villageCode,
          nonce,
          chainId
        ]
      );

      // Kades menandatangani messageHash menggunakan private key miliknya
      const signature = await verifierKades.signMessage(ethers.getBytes(messageHash));

      // Relayer (misalnya akun server/admin) mengirimkan transaksi atas nama desa
      await expect(
        auditTrail.connect(admin).recordMutationWithSignature(
          sampleResidentHash,
          sampleDataStateHash1,
          newDecile,
          operator.address,
          verifierKades.address,
          musdesDocCid,
          villageCode,
          signature
        )
      ).to.emit(auditTrail, "DecileMutationRecorded");

      const [isValid, currentDecile] = await auditTrail.verifyIntegrity(sampleResidentHash, sampleDataStateHash1);
      expect(isValid).to.be.true;
      expect(currentDecile).to.equal(newDecile);
    });
  });
});
