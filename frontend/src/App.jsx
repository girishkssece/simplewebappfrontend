import { useEffect, useState } from 'react';
import { api, API_BASE_URL } from './api';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [health, setHealth] = useState({ status: 'checking', database: 'unknown' });

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const [healthRes, tasksRes] = await Promise.all([
        api.checkHealth().catch(() => ({ status: 'offline', database: 'disconnected' })),
        api.getTasks(),
      ]);
      setHealth(healthRes);
      setTasks(tasksRes);
    } catch (err) {
      setHealth({ status: 'offline', database: 'disconnected' });
      setError(
        `${err.message}. If the backend is on Render free tier, wait ~30 seconds for cold start and retry.`
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      const newTask = await api.createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
      });
      setTasks((prev) => [newTask, ...prev]);
      setTitle('');
      setDescription('');
      setPriority('medium');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(task) {
    setError('');
    try {
      const updated = await api.updateTask(task._id, { completed: !task.completed });
      setTasks((prev) => prev.map((item) => (item._id === task._id ? updated : item)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="page">
      <header className="header">
        <div>
          <p className="eyebrow">MERN Stack • Vercel + Render Ready</p>
          <h1>Task Board</h1>
          <p className="subtitle">
            Connected to API: <code>{API_BASE_URL}</code>
          </p>
        </div>

        <div className={`status-pill status-${health.status}`}>
          <span className="dot" />
          <span>
            API: {health.status} • DB: {health.database}
          </span>
        </div>
      </header>

      <main className="layout">
        <section className="card form-card">
          <h2>Add New Task</h2>
          <form onSubmit={handleCreate} className="task-form">
            <label>
              Title *
              <input
                type="text"
                placeholder="e.g., Deploy backend on Render"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
            </label>

            <label>
              Notes (optional)
              <textarea
                rows="3"
                placeholder="Add details or reminder notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
              />
            </label>

            <label>
              Priority
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add Task'}
            </button>
          </form>
        </section>

        <section className="card list-card">
          <div className="list-toolbar">
            <div>
              <h2>Tasks ({tasks.length})</h2>
              <p className="meta">
                {completedCount} completed • {tasks.length - completedCount} remaining
              </p>
            </div>

            <div className="filter-group">
              {['all', 'active', 'completed'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`filter-btn ${filter === tab ? 'active' : ''}`}
                  onClick={() => setFilter(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
              <button type="button" className="filter-btn" onClick={loadDashboard} title="Refresh">
                Refresh
              </button>
            </div>
          </div>

          {error && <div className="alert-error">{error}</div>}

          {loading ? (
            <div className="empty-state">Loading tasks from backend...</div>
          ) : filteredTasks.length === 0 ? (
            <div className="empty-state">
              No tasks in this view. Add one on the left to test MongoDB persistence!
            </div>
          ) : (
            <ul className="task-list">
              {filteredTasks.map((task) => (
                <li key={task._id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                  <label className="task-check">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggle(task)}
                    />
                    <div className="task-content">
                      <div className="task-title-row">
                        <span className="task-title">{task.title}</span>
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                      </div>
                      {task.description && <p className="task-desc">{task.description}</p>}
                    </div>
                  </label>

                  <button
                    type="button"
                    className="btn-delete"
                    onClick={() => handleDelete(task._id)}
                    aria-label={`Delete ${task.title}`}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
