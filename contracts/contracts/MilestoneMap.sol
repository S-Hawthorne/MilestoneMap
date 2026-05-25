// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MilestoneMap {
    struct Milestone {
        address achiever;
        string title;
        string description;
        string category;
        uint256 celebrations;
        uint256 createdAt;
    }

    Milestone[] public milestones;
    mapping(uint256 => mapping(address => bool)) public hasCelebrated;
    mapping(address => uint256[]) private myMilestones;

    function addMilestone(string calldata title, string calldata description, string calldata category) external returns (uint256) {
        uint256 id = milestones.length;
        milestones.push(Milestone(msg.sender, title, description, category, 0, block.timestamp));
        myMilestones[msg.sender].push(id);
        return id;
    }

    function celebrate(uint256 id) external {
        require(milestones[id].achiever != msg.sender, "Can't celebrate own");
        require(!hasCelebrated[id][msg.sender], "Already celebrated");
        hasCelebrated[id][msg.sender] = true;
        milestones[id].celebrations++;
    }

    function getJourney(address addr) external view returns (uint256[] memory) { return myMilestones[addr]; }
    function getMilestone(uint256 id) external view returns (Milestone memory) { return milestones[id]; }

    function getRecent(uint256 count) external view returns (Milestone[] memory) {
        uint256 total = milestones.length;
        uint256 n = count > total ? total : count;
        Milestone[] memory result = new Milestone[](n);
        for (uint256 i = 0; i < n; i++) result[i] = milestones[total - 1 - i];
        return result;
    }

    function totalMilestones() external view returns (uint256) { return milestones.length; }
}
