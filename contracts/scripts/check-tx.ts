import { ethers } from "hardhat";

async function main() {
  const provider = new ethers.JsonRpcProvider("https://testnet.hashio.io/api");
  const txHash = "0xeef30507f0b9a2b8f858773dcff74f8d579586546723859390f8bb3715681f4c";

  const tx = await provider.getTransaction(txHash);
  const receipt = await provider.getTransactionReceipt(txHash);

  console.log("=== Transaction Details ===");
  console.log("From:", tx?.from);
  console.log("To:", tx?.to);
  console.log("Value sent:", ethers.formatEther(tx?.value || 0), "HBAR");
  console.log("Gas Limit:", tx?.gasLimit.toString());
  console.log("Gas Price:", ethers.formatUnits(tx?.gasPrice || 0, "gwei"), "gwei");

  console.log("\n=== Receipt ===");
  console.log("Status:", receipt?.status === 1 ? "SUCCESS" : "FAILED");
  console.log("Gas Used:", receipt?.gasUsed.toString());
  console.log("Block:", receipt?.blockNumber);

  if (receipt) {
    console.log("\n=== Events ===");
    for (const log of receipt.logs) {
      console.log("Log:", log.address, log.topics[0]);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
