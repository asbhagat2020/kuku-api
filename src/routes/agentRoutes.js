const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');
const { adminauth } = require('../middlewares/adminAuth');

// Agent CRUD routes
router.get('/all', adminauth, agentController.getAgents); // Get all agents
router.post('/create', adminauth, agentController.createAgent); // Create a new agent
router.put('/update/:id', adminauth, agentController.updateAgent); // Update an agent by ID
router.delete('/delete/:id', adminauth, agentController.deleteAgent); // Delete an agent by ID

// QC Status Update route
router.put('/:agentId/assignments/:orderId/update-qc', adminauth, agentController.updateQcStatus); // Update QC status for an assignment

module.exports = router;