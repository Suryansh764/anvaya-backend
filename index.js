const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const { initializeDatabase } = require("./db/db.connect");

const Lead = require("./models/lead.models");
const SalesAgent = require("./models/salesAgent.models");
const Comment = require("./models/comment.models");
const Tag = require("./models/tag.models");

const app = express();
app.use(express.json());

const allowedOrigins = [
  "http://localhost:5173",
];

app.use(cors());

initializeDatabase()
  .then(() => console.log("Database connected successfully"))
  .catch(err => {
    console.error("Database connection failed", err);
    process.exit(1);
  });

app.get("/", (req, res) => {
  res.send("Anvaya CRM API Running");
});

// Lead Routes
app.post("/api/leads", async (req, res) => {
  try {
    const lead = new Lead(req.body);
    await lead.save();
    res.status(201).json({ message: "Lead created", data: lead });
  } catch (error) {
    res.status(500).json({ message: "Failed to create lead", error: error.message });
  }
});

app.get("/api/leads", async (req, res) => {
  try {
    const { status } = req.query;

    let filter = {};

    if (status) {
      if (status.toLowerCase() === "active") {
        filter.status = { $ne: "Closed" }; // Active = Not Closed
      } else {
        filter.status = { $regex: new RegExp(`^${status}$`, "i") }; // Match status exactly (case-insensitive)
      }
    }

    const leads = await Lead.find(filter)
      .populate("salesAgent", "name email")
      .populate("tags");

    res.json({ data: { leads } });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch leads",
      error: error.message,
    });
  }
});

app.get("/api/leads/:leadId", async (req, res) => {
  try {
    const { leadId } = req.params;
    
    console.log('Fetching lead with ID:', leadId);
    
    const lead = await Lead.findById(leadId)
      .populate("salesAgent", "name email")
      .populate("tags");
    
    if (!lead) {
      return res.status(404).json({ message: "Lead not found" });
    }
    
    console.log('Lead found successfully');
    res.json({ data: { lead } });
  } catch (error) {
    console.error('Error fetching lead:', error);
    res.status(500).json({ message: "Failed to fetch lead", error: error.message });
  }
});

app.delete("/api/leads/:leadId", async (req, res) => {
  try {
    const { leadId } = req.params;

    console.log("Attempting to delete lead with ID:", leadId);

    const deletedLead = await Lead.findByIdAndDelete(leadId);

    if (!deletedLead) {
      return res.status(404).json({ message: "Lead not found" });
    }

    console.log("Lead deleted successfully");
    res.json({ message: "Lead deleted successfully" });
  } catch (error) {
    console.error("Error deleting lead:", error);
    res.status(500).json({ message: "Failed to delete lead", error: error.message });
  }
});


// SalesAgent Routes
app.post("/api/agents", async (req, res) => {
  try {
    const agent = new SalesAgent(req.body);
    await agent.save();
    res.status(201).json({ message: "Agent created", data: agent });
  } catch (error) {
    res.status(500).json({ message: "Failed to create agent", error: error.message });
  }
});

app.get("/api/agents", async (req, res) => {
  try {
    const agents = await SalesAgent.find();
    res.json({ data: { agents } });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch agents", error: error.message });
  }
});

app.get("/api/agents/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid agent ID" });
  }

  try {
    const agent = await SalesAgent.findById(id);
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    res.json({ data: { agent } });
  } catch (error) {
    console.error("Error fetching agent:", error);
    res.status(500).json({ message: "Failed to fetch agent", error: error.message });
  }
});
app.put("/api/agents/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    console.log('Updating agent with ID:', id);
    console.log('Update data:', updateData);
    
    const updatedAgent = await SalesAgent.findByIdAndUpdate(
      id, 
      updateData, 
      { new: true, runValidators: true }
    );
    
    if (!updatedAgent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    
    console.log('Agent updated successfully:', updatedAgent);
    res.json({ data: { agent: updatedAgent } });
  } catch (error) {
    console.error('Error updating agent:', error);
    res.status(500).json({ message: "Failed to update agent", error: error.message });
  }
});
app.delete("/api/agents/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('Deleting agent with ID:', id);
    
    const deletedAgent = await SalesAgent.findByIdAndDelete(id);
    
    if (!deletedAgent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    
    console.log('Agent deleted successfully');
    res.json({ message: "Agent deleted successfully" });
  } catch (error) {
    console.error('Error deleting agent:', error);
    res.status(500).json({ message: "Failed to delete agent", error: error.message });
  }
});

// Comment Routes
app.post("/api/leads/:id/comments", async (req, res) => {
  const leadId = req.params.id;
  const { text, author } = req.body;
  


  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    return res.status(400).json({ message: "Invalid lead ID" });
  }

  if (!text || typeof text !== "string") {
    return res.status(400).json({ message: "Comment text is required" });
  }

  if (!author || !mongoose.Types.ObjectId.isValid(author)) {
    return res.status(400).json({ message: "Valid author ID is required" });
  }

  try {

    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({ message: "Lead not found" });
    }


    const comment = new Comment({
      commentText: text,
      lead: leadId,
      author
    });

    await comment.save();
const populatedComment = await comment.populate('author', 'name email');
res.status(201).json({ message: "Comment added", data: populatedComment });

  } catch (error) {
    res.status(500).json({ message: "Failed to add comment", error: error.message });
  }
});


app.get('/api/leads/:id/comments', async (req, res) => {
  try {
    const leadId = req.params.id;

    const comments = await Comment.find({ lead: leadId })
      .populate('author', 'name email') 
      .sort({ createdAt: -1 }); 

    res.status(200).json({ comments });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ message: 'Failed to fetch comments', error: error.message });
  }
});
app.get("/api/comments/:leadId", async (req, res) => {
  try {
    const leadId = req.params.leadId;

    const comments = await Comment.find({ lead: leadId })
      .populate('author', 'name') 
      .sort({ createdAt: -1 });   

    res.status(200).json({ success: true, comments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching comments.' });
  }
});

// Status route 
app.get("/api/leads/status/:status", async (req, res) => {
  try {
    const { status } = req.params;

    const leads = await Lead.find({
      status: { $regex: new RegExp(`^${status}$`, 'i') } // case-insensitive match
    })
      .populate("salesAgent", "name email")
      .populate("tags");

    res.json({ data: { leads } });
  } catch (error) {
    console.error("Error fetching leads by status:", error);
    res.status(500).json({ message: "Failed to fetch leads", error: error.message });
  }
});




// Tag Routes 
app.post("/api/tags", async (req, res) => {
  try {
    const tag = new Tag(req.body);
    await tag.save();
    res.status(201).json({ message: "Tag created", data: tag });
  } catch (error) {
    res.status(500).json({ message: "Failed to create tag", error: error.message });
  }
});

app.get("/api/tags", async (req, res) => {
  try {
    const tags = await Tag.find();
    res.json({ data: { tags } });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch tags", error: error.message });
  }
});

app.get("/api/reports/lead-status", async (req, res) => {
  const statusCounts = await Lead.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);
  res.json({ data: { statusCounts } });
});

app.put("/api/leads/:leadId", async (req, res) => {
  try {
    const leadId = req.params.leadId;
    const updateData = req.body;

    const existingLead = await Lead.findById(leadId);
    if (!existingLead) {
      return res.status(404).json({ message: "Lead not found" });
    }

    const originalStatus = existingLead.status;
    const newStatus = updateData.status;

    
    if (newStatus && newStatus !== originalStatus) {
      updateData.updatedAt = Date.now();
    } else {
      
      delete updateData.updatedAt;
    }

    const updatedLead = await Lead.findByIdAndUpdate(leadId, updateData, {
      new: true,
      runValidators: true,
    });

    res.json({ message: "Lead updated", data: updatedLead });
  } catch (err) {
    console.error("Error updating lead:", err);
    res.status(500).json({ message: "Failed to update lead", error: err.message });
  }
});


app.get("/api/reports", async (req, res) => {
  try {
    const totalLeads = await Lead.countDocuments();
    const closedLeads = await Lead.countDocuments({ status: "Closed" });

    const leadsByStatusAgg = await Lead.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    const leadsByStatus = leadsByStatusAgg.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    const leadsByPriorityAgg = await Lead.aggregate([
      { $group: { _id: "$priority", count: { $sum: 1 } } }
    ]);
    const leadsByPriority = leadsByPriorityAgg.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    const leadsByAgentAgg = await Lead.aggregate([
      {
        $group: {
          _id: "$salesAgent",
          total: { $sum: 1 },
          closed: {
            $sum: {
              $cond: [{ $eq: ["$status", "Closed"] }, 1, 0]
            }
          }
        }
      },
      {
        $lookup: {
          from: "salesagents",
          localField: "_id",
          foreignField: "_id",
          as: "agent"
        }
      },
      { $unwind: "$agent" },
      {
        $project: {
          name: "$agent.name",
          count: "$total",
          closed: "$closed"
        }
      }
    ]);

    const avgTimeToCloseAgg = await Lead.aggregate([
      {
        $match: { timeToClose: { $ne: null } }
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: "$timeToClose" }
        }
      }
    ]);
    const averageTimeToClose = Math.round(avgTimeToCloseAgg[0]?.avgTime || 0);

    const recentActivity = await Lead.find()
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate("salesAgent", "name")
      .select("name status salesAgent updatedAt");

    res.json({
      data: {
        totalLeads,
        closedLeads,
        activeLeads: totalLeads - closedLeads,
        leadsByStatus,
        leadsByPriority,
        leadsByAgent: leadsByAgentAgg,
        averageTimeToClose,
        recentActivity: recentActivity.map((lead) => ({
  _id: lead._id,
  name: lead.name,
  status: lead.status,
  agent: lead.salesAgent?.name || "Unassigned",
  updatedAt: lead.updatedAt
}))

      }
    });
  } catch (err) {
    console.error("Error generating reports:", err);
    res.status(500).json({
      message: "Error generating reports",
      error: err.message
    });
  }
});

app.get("/api/agents/:id", async (req, res) => {
  try {
    const agent = await SalesAgent.findById(req.params.id);

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    res.json({ data: { agent } });
  } catch (error) {
    console.error("Error fetching agent:", error);
    res.status(500).json({ message: "Failed to fetch agent", error: error.message });
  }
});

app.get("/api/agents/:id/leads", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid agent ID" });
  }

  try {
    const leads = await Lead.find({ salesAgent: id })
      .populate("tags")
      .populate("salesAgent", "name email");

    res.json({ data: { leads } });
  } catch (error) {
    console.error("Error fetching agent's leads:", error);
    res.status(500).json({ message: "Failed to fetch agent leads", error: error.message });
  }
});



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
