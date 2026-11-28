
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("RemitChainModule", (m) => {

  // Step 1: Deploy our RemitPK ERC-20 cryptocurrency
  const token = m.contract("RemitPKToken");

  // Step 2: Deploy escrow using the token's address
  const escrow = m.contract("RemittanceEscrow", [token]);

  // Return both deployed contracts
  return { token, escrow };

});
