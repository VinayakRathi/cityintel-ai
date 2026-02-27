const Notification = require('../models/Notification');

async function createNotification(userId, grievanceId, ticketId, message, type, metadata = {}) {
  try {
    const notification = new Notification({
      userId,
      grievanceId,
      ticketId,
      message,
      type,
      metadata
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
}

async function notifyStatusChange(grievance, previousStatus, newStatus) {
  const statusMessages = {
    'pending': 'Your ticket is pending review',
    'assigned': 'Your ticket has been assigned to a technician',
    'in-progress': 'Work has started on your ticket',
    'resolved': 'Your ticket has been resolved',
    'escalated': 'Your ticket has been escalated for priority handling',
    'overdue': 'Your ticket is overdue and has been escalated'
  };

  const message = statusMessages[newStatus] || `Your ticket status changed to ${newStatus}`;

  return await createNotification(
    grievance.citizenId,
    grievance._id,
    grievance._id.toString().slice(-8).toUpperCase(),
    message,
    'status',
    { previousStatus, newStatus }
  );
}

async function notifyEscalation(grievance, escalationType, escalatedTo) {
  const messages = {
    'auto-sla': `Your ticket has been auto-escalated to ${escalatedTo} due to SLA breach`,
    'manual': `Your ticket has been manually escalated to ${escalatedTo}`,
    'critical': `Your ticket has been marked as critical and escalated to ${escalatedTo}`
  };

  const message = messages[escalationType] || `Your ticket has been escalated to ${escalatedTo}`;

  return await createNotification(
    grievance.citizenId,
    grievance._id,
    grievance._id.toString().slice(-8).toUpperCase(),
    message,
    'escalation',
    { escalationType, escalatedTo }
  );
}

async function notifyResolution(grievance, resolvedBy) {
  const message = `Your ticket has been successfully resolved by ${resolvedBy}. Please provide your feedback.`;

  return await createNotification(
    grievance.citizenId,
    grievance._id,
    grievance._id.toString().slice(-8).toUpperCase(),
    message,
    'resolved',
    { resolvedBy }
  );
}

async function notifyTechnicianAssigned(grievance, technicianName) {
  const message = `Technician ${technicianName} has been assigned to your ticket`;

  return await createNotification(
    grievance.citizenId,
    grievance._id,
    grievance._id.toString().slice(-8).toUpperCase(),
    message,
    'assigned',
    { technicianName }
  );
}

module.exports = {
  createNotification,
  notifyStatusChange,
  notifyEscalation,
  notifyResolution,
  notifyTechnicianAssigned
};
