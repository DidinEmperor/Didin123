// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AccessControlManager
 * @dev Mengelola hak akses berbasis peran untuk Sistem Pendataan Desil Desa.
 * Memisahkan hak input (Operator), persetujuan (Verifikator/Kades), dan audit (Auditor).
 */
contract AccessControlManager is AccessControl {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");

    event RoleGrantedWithMetadata(bytes32 indexed role, address indexed account, address indexed sender, string metadata);
    event RoleRevokedWithMetadata(bytes32 indexed role, address indexed account, address indexed sender);

    constructor(address initialAdmin) {
        require(initialAdmin != address(0), "Admin address invalid");
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(AUDITOR_ROLE, initialAdmin);
    }

    /**
     * @dev Menambahkan role dengan metadata instansi/nama jabatan.
     */
    function grantRoleWithMetadata(
        bytes32 role,
        address account,
        string calldata metadata
    ) external onlyRole(getRoleAdmin(role)) {
        grantRole(role, account);
        emit RoleGrantedWithMetadata(role, account, msg.sender, metadata);
    }

    /**
     * @dev Memeriksa apakah suatu address adalah Operator Desa aktif.
     */
    function isOperator(address account) external view returns (bool) {
        return hasRole(OPERATOR_ROLE, account);
    }

    /**
     * @dev Memeriksa apakah suatu address adalah Verifikator (Kepala Desa) aktif.
     */
    function isVerifier(address account) external view returns (bool) {
        return hasRole(VERIFIER_ROLE, account);
    }

    /**
     * @dev Memeriksa apakah suatu address adalah Auditor/Pengawas.
     */
    function isAuditor(address account) external view returns (bool) {
        return hasRole(AUDITOR_ROLE, account) || hasRole(DEFAULT_ADMIN_ROLE, account);
    }
}
