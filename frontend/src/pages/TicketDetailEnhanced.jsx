import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import NotificationBell from '../components/common/NotificationBell';

const TicketDetailEnhanced = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 5, comment: '' });
  const [refining, setRefining] = useState(false);

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3000/api/city-issues/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setTicket(response.data.ticket);
      }
    } catch (error) {
      console.error('Fetch ticket error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefineFeedback = async () => {
    if (!feedback.comment.trim()) return;

    setRefining(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:3000/api/feedback/refine',
        { comment: feedback.comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setFeedback({ ...feedback, comment: response.data.refinedComment });
      }
    } catch (error) {
      console.error('Refine feedback error:', error);
    } finally {
      setRefining(false);
    }
  };

  const handleSubmitFeedback = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `http://localhost:3000/api/grievances/${ticket._id}/feedback`,
        {
          feedback: {
            rating: feedback.rating,
            comment: feedback.comment,
            submittedAt: new Date()
          }
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert('Feedback submitted successfully!');
      setShowFeedbackModal(false);
      fetchTicket();
    } catch (error) {
      console.error('Submit feedback error:', error);
      alert('Failed to submit feedback');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      assigned: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      'in-progress': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      resolved: 'bg-green-500/20 text-green-400 border-green-500/30',
      escalated: 'bg-red-500/20 text-red-400 border-red-500/30',
      overdue: 'bg-red-500/20 text-red-400 border-red-500/30'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  };

  const getTimelineSteps = () => {
    const steps = [
      { label: 'Reported', status: 'completed', date: ticket?.createdAt },
      { label: 'Assigned to JE', status: ticket?.assignedTo ? 'completed' : 'pending', date: ticket?.assignmentDetails?.assignedAt },
      { label: 'In Progress', status: ticket?.status === 'in-progress' || ticket?.status === 'resolved' ? 'completed' : 'pending', date: null },
      { label: 'Resolved', status: ticket?.status === 'resolved' ? 'completed' : 'pending', date: ticket?.resolvedAt }
    ];

    return steps;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1120] flex items-center justify-center">
        <div className="text-cyan-400 text-xl">Loading ticket details...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-[#0b1120] flex items-center justify-center">
        <div className="text-red-400 text-xl">Ticket not found</div>
      </div>
    );
  }

  const timelineSteps = getTimelineSteps();

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
              Ticket Details
            </h1>
            <div className="flex gap-3 items-center">
              <NotificationBell />
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 rounded-lg border border-cyan-500 text-cyan-400 hover:bg-cyan-500/10 transition"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-20 max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-3xl font-bold mb-2">{ticket.title}</h2>
                  <p className="text-gray-400">Ticket #{ticket._id.slice(-8).toUpperCase()}</p>
                </div>
                <span className={`px-4 py-2 rounded-lg text-sm border ${getStatusColor(ticket.status)}`}>
                  {ticket.status}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-400 mb-1">Description</p>
                  <p className="text-lg">{ticket.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Category</p>
                    <p className="text-lg capitalize">{ticket.category}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Department</p>
                    <p className="text-lg capitalize">{ticket.department}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Priority</p>
                    <p className="text-lg">P{ticket.priorityScore}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Reported</p>
                    <p className="text-lg">{new Date(ticket.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-400 mb-1">Location</p>
                  <p className="text-lg">{ticket.address}</p>
                </div>
              </div>

              {ticket.images && ticket.images.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm text-gray-400 mb-3">Evidence Photos</p>
                  <div className="grid grid-cols-2 gap-4">
                    {ticket.images.map((img, idx) => (
                      <img
                        key={idx}
                        src={
                          typeof img === 'string'
                            ? img.startsWith('http')
                              ? img
                              : `http://localhost:3000${img}`
                            : img.url?.startsWith('http')
                              ? img.url
                              : `http://localhost:3000${img.url || ''}`
                        }
                        alt={`Evidence ${idx + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {ticket.status === 'resolved' && ticket.resolutionProof && (
                <div className="mt-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <h3 className="text-xl font-bold text-green-400 mb-3">Resolution Proof</h3>
                  <p className="text-gray-300 mb-4">{ticket.resolutionProof.description}</p>
                  {ticket.resolutionProof.images && ticket.resolutionProof.images.length > 0 && (
                    <div className="grid grid-cols-2 gap-4">
                      {ticket.resolutionProof.images.map((img, idx) => (
                        <div key={idx}>
                          <p className="text-xs text-gray-400 mb-2">{idx === 0 ? 'Before' : 'After'}</p>
                          <img
                            src={
                              typeof img === 'string'
                                ? img.startsWith('http')
                                  ? img
                                  : `http://localhost:3000${img}`
                                : img.url?.startsWith('http')
                                  ? img.url
                                  : `http://localhost:3000${img.url || ''}`
                            }
                            alt={`Resolution ${idx + 1}`}
                            className="w-full h-48 object-cover rounded-lg"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  {!ticket.feedback && (
                    <button
                      onClick={() => setShowFeedbackModal(true)}
                      className="mt-4 px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-lg hover:scale-105 transition"
                    >
                      Provide Feedback
                    </button>
                  )}
                </div>
              )}

              {ticket.feedback && (
                <div className="mt-6 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                  <h3 className="text-xl font-bold text-cyan-400 mb-3">Your Feedback</h3>
                  <div className="flex items-center gap-2 mb-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <span key={star} className={star <= ticket.feedback.rating ? 'text-yellow-400' : 'text-gray-600'}>
                        ⭐
                      </span>
                    ))}
                  </div>
                  <p className="text-gray-300">{ticket.feedback.comment}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold mb-6">Progress Timeline</h3>
              <div className="space-y-6">
                {timelineSteps.map((step, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        step.status === 'completed' ? 'bg-green-500' : 'bg-gray-600'
                      }`}>
                        {step.status === 'completed' ? '✓' : idx + 1}
                      </div>
                      {idx < timelineSteps.length - 1 && (
                        <div className={`w-0.5 h-12 ${
                          step.status === 'completed' ? 'bg-green-500' : 'bg-gray-600'
                        }`}></div>
                      )}
                    </div>
                    <div className="flex-1 pb-6">
                      <p className="font-semibold">{step.label}</p>
                      {step.date && (
                        <p className="text-sm text-gray-400">{new Date(step.date).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {ticket.escalationType && (
                <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 font-semibold">
                    {ticket.escalationType === 'auto-sla' && '⚠️ Auto-escalated due to SLA breach'}
                    {ticket.escalationType === 'manual' && '⚠️ Manually escalated'}
                    {ticket.escalationType === 'critical' && '🚨 Critical escalation'}
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    Escalated to: {ticket.currentLevel}
                  </p>
                </div>
              )}
            </div>

            {ticket.assignmentDetails && (
              <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold mb-4">Assigned To</h3>
                <p className="text-lg">{ticket.assignmentDetails.technicianName}</p>
                <p className="text-sm text-gray-400">Technician ID: {ticket.assignmentDetails.technicianId}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0f1729] border border-cyan-500/30 rounded-2xl p-8 max-w-md w-full">
            <h3 className="text-2xl font-bold mb-6">Provide Feedback</h3>

            <div className="mb-6">
              <p className="text-sm text-gray-400 mb-3">Rate your experience</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setFeedback({ ...feedback, rating: star })}
                    className="text-3xl transition hover:scale-110"
                  >
                    {star <= feedback.rating ? '⭐' : '☆'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <p className="text-sm text-gray-400 mb-3">Your feedback</p>
              <textarea
                value={feedback.comment}
                onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500 text-white"
                rows="4"
                placeholder="Share your experience..."
              />
              <button
                onClick={handleRefineFeedback}
                disabled={refining || !feedback.comment.trim()}
                className="mt-2 text-sm text-cyan-400 hover:text-cyan-300 transition disabled:opacity-50"
              >
                {refining ? '✨ Refining...' : '✨ Refine with AI'}
              </button>
            </div>

            <div className="flex gap-4">
              <button
                onClick={handleSubmitFeedback}
                disabled={!feedback.comment.trim()}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-lg hover:scale-105 transition disabled:opacity-50"
              >
                Submit Feedback
              </button>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="px-6 py-3 border border-gray-500 text-gray-400 rounded-lg hover:bg-gray-500/10 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketDetailEnhanced;
