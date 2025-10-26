import { ethers } from "hardhat";

async function main() {
  const contractAddress = "0x2F37fEEA3F9308B02010052528939Df849BfD9e7";
  const playerAddress = "0x9c28100341c866d02abc4dc1aad5ef390117e551";

  const SimpleRPG = await ethers.getContractFactory("SimpleRPG");
  const rpg = SimpleRPG.attach(contractAddress);

  const balance = await rpg.balances(playerAddress);
  console.log("Player address:", playerAddress);
  console.log("Balance in contract:", ethers.formatEther(balance), "HBAR");
  console.log("Balance in wei:", balance.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
