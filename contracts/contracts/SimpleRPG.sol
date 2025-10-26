// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SimpleRPG {
    struct Character {
        address owner;
        string name;
        uint8 classId; // 0: Warrior, 1: Mage, 2: Ranger
        uint8 level;
        uint32 hp;
        uint32 atk;
        uint32 def;
    }

    uint256 public nextCharacterId = 1;
    mapping(uint256 => Character) public characters;

    // Player balances (in-game currency)
    mapping(address => uint256) public balances;

    // Treasury address (collects fees)
    address public treasury;

    // Fees (in tinybar: 1 HBAR = 100_000_000 tinybar)
    uint256 public constant CREATE_CHARACTER_FEE = 10_000_000; // 0.1 HBAR
    uint256 public constant EXPLORE_DUNGEON_FEE = 5_000_000;   // 0.05 HBAR

    event CharacterCreated(address indexed owner, uint256 indexed characterId, uint8 classId, string name);
    event BattleResult(uint256 indexed characterId, uint256 indexed dungeonId, bool win, uint8 drops);
    event ItemDropped(uint256 indexed characterId, uint256 indexed itemId, uint8 rarity);
    event Deposited(address indexed player, uint256 amount);
    event Withdrawn(address indexed player, uint256 amount);
    event FeeCollected(address indexed treasury, uint256 amount);

    constructor(address _treasury) {
        require(_treasury != address(0), "Invalid treasury address");
        treasury = _treasury;
    }

    // Deposit HBAR into the game
    function deposit() external payable {
        require(msg.value > 0, "Must deposit some HBAR");
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    // Withdraw HBAR from the game
    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
        emit Withdrawn(msg.sender, amount);
    }

    function createCharacter(string memory name, uint8 classId) external {
        require(classId <= 2, "Invalid class");
        require(balances[msg.sender] >= CREATE_CHARACTER_FEE, "Insufficient balance");

        balances[msg.sender] -= CREATE_CHARACTER_FEE;
        balances[treasury] += CREATE_CHARACTER_FEE;
        emit FeeCollected(treasury, CREATE_CHARACTER_FEE);

        uint256 id = nextCharacterId++;
        (uint32 hp, uint32 atk, uint32 defn) = baseStats(classId);
        characters[id] = Character({
            owner: msg.sender,
            name: name,
            classId: classId,
            level: 1,
            hp: hp,
            atk: atk,
            def: defn
        });

        emit CharacterCreated(msg.sender, id, classId, name);
    }

    function baseStats(uint8 classId) internal pure returns (uint32 hp, uint32 atk, uint32 defn) {
        if (classId == 0) {
            return (120, 10, 8); // Warrior
        } else if (classId == 1) {
            return (80, 14, 5); // Mage
        } else {
            return (100, 12, 6); // Ranger
        }
    }

    function exploreDungeon(uint256 characterId, uint256 dungeonId, uint256 seed) external {
        Character storage c = characters[characterId];
        require(c.owner != address(0), "Character not found");
        require(c.owner == msg.sender, "Not owner");
        require(balances[msg.sender] >= EXPLORE_DUNGEON_FEE, "Insufficient balance");

        balances[msg.sender] -= EXPLORE_DUNGEON_FEE;
        balances[treasury] += EXPLORE_DUNGEON_FEE;
        emit FeeCollected(treasury, EXPLORE_DUNGEON_FEE);

        uint8 difficulty = uint8(dungeonId % 3); // 0: easy, 1: normal, 2: hard
        uint32 enemyPower = uint32(12 + 10 * difficulty + (dungeonId % 7));

        uint256 rnd = uint256(keccak256(abi.encode(seed, msg.sender, characterId, dungeonId)));
        uint32 r100 = uint32(rnd % 100);

        uint32 playerScore = uint32(c.atk + (c.def / 2) + (uint32(c.level) * 2)) + (r100 % 10);
        uint32 enemyScore = enemyPower + (r100 / 10); // adds 0..9

        bool win = playerScore >= enemyScore;
        uint8 drops = 0;
        if (win) {
            // Level up and small stat increases for demo purposes
            if (c.level < type(uint8).max) {
                c.level += 1;
            }
            c.atk += 1;
            c.def += 1;

            // 1-2 drops
            drops = uint8(1 + (r100 % 2));

            // Emit placeholder ItemDropped events with pseudo IDs/rarity
            for (uint8 i = 0; i < drops; i++) {
                uint256 itemId = uint256(keccak256(abi.encode(rnd, i)));
                uint8 rarity = uint8((r100 + i) % 3); // 0: common, 1: rare, 2: epic
                emit ItemDropped(characterId, itemId, rarity);
            }
        }

        emit BattleResult(characterId, dungeonId, win, drops);
    }
}
