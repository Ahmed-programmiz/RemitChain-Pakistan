
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const ReceiptModule = buildModule("ReceiptModule", (m) => {

    const escrowAddress =
        "0xec674266966404249948c63324a45b8a0b2a346a";

    const receiptNFT = m.contract(
        "RemittanceReceiptNFT",
        [escrowAddress]
    );

    return { receiptNFT };

});

export default ReceiptModule;
