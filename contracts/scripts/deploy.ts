import { ethers } from "hardhat";

async function main() {
  const treasuryAddress = "0x7a96225832ab7171Bc2f055dD785B9E2012a177b";

  const SimpleRPG = await ethers.getContractFactory("SimpleRPG");
  const rpg = await SimpleRPG.deploy(treasuryAddress);
  await rpg.waitForDeployment();

  const deployedAddress = await rpg.getAddress();
  console.log("SimpleRPG deployed to:", deployedAddress);
  console.log("Treasury address:", treasuryAddress);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
