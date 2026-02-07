const Agent = require('../models/agents');
const { v4: uuidv4 } = require('uuid');

// Get all agents
exports.getAgents = async (req, res) => {
  try {
    const agents = await Agent.find().sort({ createdAt: -1 });
    res.json(agents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create new agent
exports.createAgent = async (req, res) => {
  try {
    const { type } = req.body;
    const agentId = `${type === 'Pickup' ? 'PU' : 'DL'}-${uuidv4().slice(0,3).toUpperCase()}`;
    
    const agent = new Agent({
      agentId,
      ...req.body,
      currentRoute: "Warehouse Hub",
      assignments: []
    });

    const newAgent = await agent.save();
    res.status(201).json(newAgent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update agent
exports.updateAgent = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!agent) return res.status(404).json({ message: 'Agent not found' });
    res.json(agent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete agent
exports.deleteAgent = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndDelete(req.params.id);
    if (!agent) return res.status(404).json({ message: 'Agent not found' });
    res.json({ message: 'Agent deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update QC Status
exports.updateQcStatus = async (req, res) => {
  try {
    const { agentId, orderId } = req.params;
    const { status } = req.body;

    const agent = await Agent.findOne({ agentId });
    if (!agent) return res.status(404).json({ message: 'Agent not found' });

    const assignment = agent.assignments.id(orderId);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    assignment.qcStatus = status;
    agent.lastActivity = Date.now();
    
    await agent.save();
    res.json(agent);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};