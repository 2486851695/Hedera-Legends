import { expect } from "chai";
import { ethers } from "hardhat";

describe("SimpleRPG", function () {
  it("creates a character and emits event", async function () {
    const [owner] = await ethers.getSigners();
    const SimpleRPG = await ethers.getContractFactory("SimpleRPG");
    const rpg = await SimpleRPG.deploy();
    await rpg.waitForDeployment();

    const tx = await rpg.connect(owner).createCharacter("Alice", 0);
    await expect(tx).to.emit(rpg, "CharacterCreated").withArgs(owner.address, 1n, 0, "Alice");

    const character = await rpg.characters(1);
    expect(character.owner).to.equal(owner.address);
    expect(character.classId).to.equal(0);
    expect(character.level).to.equal(1);
  });

  it("explores a dungeon and emits battle + item events deterministically", async function () {
    const [owner] = await ethers.getSigners();
    const SimpleRPG = await ethers.getContractFactory("SimpleRPG");
    const rpg = await SimpleRPG.deploy();
    await rpg.waitForDeployment();

    // Create character id=1, class 0 (Warrior)
    await rpg.connect(owner).createCharacter("Bob", 0);

    const characterBefore = await rpg.characters(1);
    expect(characterBefore.level).to.equal(1);
    expect(characterBefore.atk).to.equal(10);
    expect(characterBefore.def).to.equal(8);

    const seed = 12345n;
    const coder = ethers.AbiCoder.defaultAbiCoder();
    const encoded = coder.encode(["uint256", "address", "uint256", "uint256"], [seed, owner.address, 1n, 0n]);
    const rndHash = ethers.keccak256(encoded);
    const rnd = BigInt(rndHash);
    const r100 = Number(rnd % 100n);

    const difficulty = 0; // dungeonId 0
    const enemyPower = 12 + 10 * difficulty + (0 % 7); // = 12
    const playerScore = 10 + Math.floor(8 / 2) + (1 * 2) + (r100 % 10); // = 16 + (r100 % 10)
    const enemyScore = enemyPower + Math.floor(r100 / 10);
    const win = playerScore >= enemyScore;
    const drops = win ? (1 + (r100 % 2)) : 0;

    const tx = await rpg.connect(owner).exploreDungeon(1n, 0n, seed);
    await expect(tx).to.emit(rpg, "BattleResult").withArgs(1n, 0n, win, drops);

    const receipt = await tx.wait();
    const itemDroppedEvents = receipt?.logs?.filter((l) => {
      try {
        const parsed = rpg.interface.parseLog({ topics: l.topics as string[], data: l.data });
        return parsed?.name === "ItemDropped";
      } catch {
        return false;
      }
    }) || [];

    expect(itemDroppedEvents.length).to.equal(drops);

    const characterAfter = await rpg.characters(1);
    if (win) {
      expect(characterAfter.level).to.equal(2);
      expect(characterAfter.atk).to.equal(11);
      expect(characterAfter.def).to.equal(9);
    } else {
      expect(characterAfter.level).to.equal(1);
      expect(characterAfter.atk).to.equal(10);
      expect(characterAfter.def).to.equal(8);
    }
  });
});
