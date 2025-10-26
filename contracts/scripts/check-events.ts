import { ethers } from "hardhat";

async function main() {
  const provider = new ethers.JsonRpcProvider("https://testnet.hashio.io/api");
  const contractAddress = "0x2F37fEEA3F9308B02010052528939Df849BfD9e7";
  const txHash = "0xeef30507f0b9a2b8f858773dcff74f8d579586546723859390f8bb3715681f4c";

  const receipt = await provider.getTransactionReceipt(txHash);
  const iface = new ethers.Interface([
    "event Deposited(address indexed player, uint256 amount)",
  ]);

  console.log("=== Deposit Event ===");
  if (receipt) {
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() === contractAddress.toLowerCase()) {
        try {
          const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
          if (parsed?.name === "Deposited") {
            console.log("Player:", parsed.args.player);
            console.log("Amount in wei:", parsed.args.amount.toString());
            console.log("Amount in HBAR:", ethers.formatEther(parsed.args.amount));
          }
        } catch (e) {
          console.log("Could not parse log:", e);
        }
      }
    }
  }

  // Also check contract balance
  const contractBalance = await provider.getBalance(contractAddress);
  console.log("\n=== Contract Balance ===");
  console.log("Total HBAR in contract:", ethers.formatEther(contractBalance), "HBAR");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
