import { useState, useEffect } from 'react'
import { CheckCircle, Plus, Trash2, Filter, Target, Clock, AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getAcademicGoals, createAcademicGoal, updateAcademicGoal, deleteAcademicGoal, toggleGoalCompletion } from '../lib/academicGoalsApi'
import { getPathwayTasks, createPathwayTask, updatePathwayTask, deletePathwayTask, toggleTaskStatus, getTaskStats } from '../lib/pathwayTasksApi'
import toast from 'react-hot-toast'
import { useI18n } from '../context/I18nContext'

export default function AcademicProgress() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [activeTab, setActiveTab] = useState('goals')
  const [goals, setGoals] = useState([])
  const [tasks, setTasks] = useState([])
  const [goalStats, setGoalStats] = useState(null)
  const [taskStats, setTaskStats] = useState(null)

  const [newGoal, setNewGoal] = useState({
    title: '',
    description: '',
    target_date: '',
    current_level: '',
    target_level: '',
    category: 'academic'
  })

  useEffect(() => {
    if (user) {
      loadGoals()
      loadTasks()
      loadStats()
    }
  }, [user])

  async function loadGoals() {
    try {
      const data = await getAcademicGoals()
      setGoals(data)
    } catch (error) {
      toast.error('Failed to load goals: ' + error.message)
    }
  }

  async function loadTasks() {
    try {
      const data = await getPathwayTasks()
      setTasks(data)
    } catch (error) {
      toast.error('Failed to load tasks: ' + error.message)
    }
  }

  async function loadStats() {
    try {
      const goalStats = await getGoalStats()
      setGoalStats(goalStats)

      const taskStats = await getTaskStats()
      setTaskStats(taskStats)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  async function handleCreateGoal() {
    if (!newGoal.title) {
      toast.error('Please enter a goal title')
      return
    }

    try {
      const goal = await createAcademicGoal(newGoal)
      setGoals(prev => [goal, ...prev])
      setNewGoal({
        title: '',
        description: '',
        target_date: '',
        current_level: '',
        target_level: '',
        category: 'academic'
      })
      toast.success('Goal created')
      loadStats()
    } catch (error) {
      toast.error('Failed to create goal: ' + error.message)
    }
  }

  async function handleDeleteGoal(id) {
    if (!window.confirm('Delete this goal?')) return
    try {
      await deleteAcademicGoal(id)
      setGoals(prev => prev.filter(g => g.id !== id))
      toast.success('Goal deleted')
      loadStats()
    } catch (error) {
      toast.error('Failed to delete goal: ' + error.message)
    }
  }

  async function handleToggleGoal(id, completed) {
    try {
      await toggleGoalCompletion(id, !completed)
      setGoals(prev => prev.map(g => g.id === id ? { ...g, completed: !completed } : g))
      loadStats()
    } catch (error) {
      toast.error('Failed to update goal: ' + error.message)
    }
  }

  async function handleCreateTask() {
    // Create a sample task for now
    const task = {
      title: 'Research accommodation options',
      description: 'Look into student housing near your chosen institution',
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      priority: 'medium',
      status: 'pending'
    }

    try {
      const created = await createPathwayTask(task)
      setTasks(prev => [created, ...prev])
      toast.success('Task created')
      loadStats()
    } catch (error) {
      toast.error('Failed to create task: ' + error.message)
    }
  }

  async function handleDeleteTask(id) {
    if (!window.confirm('Delete this task?')) return
    try {
      await deletePathwayTask(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      toast.success('Task deleted')
      loadStats()
    } catch (error) {
      toast.error('Failed to delete task: ' + error.message)
    }
  }

  async function handleToggleTaskStatus(id, status) {
    try {
      await toggleTaskStatus(id, status)
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t))
      loadStats()
    } catch (error) {
      toast.error('Failed to update task: ' + error.message)
    }
  }

  const priorityColors = {
    low: 'bg-blue-100 text-blue-800',
    medium: 'bg-amber-100 text-amber-800',
    high: 'bg-rose-100 text-rose-800'
  }

  const statusColors = {
    pending: 'bg-stone-100 text-stone-800',
    in_progress: 'bg-blue-100 text-blue-800',
    completed: 'bg-emerald-100 text-emerald-800'
  }

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('academic')}</p>
        <h1 className="page-title">{tr('academic_progress')}</h1>
        <p className="page-sub">{tr('academic_progress_subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-stone-300">
        <button
          onClick={() => setActiveTab('goals')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'goals'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          Academic Goals
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'tasks'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          Pathway Tasks
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Stats */}
        <div className="lg:col-span-1 space-y-6">
          {activeTab === 'goals' && goalStats && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Goal Overview</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Total Goals</span>
                  <span className="font-semibold text-stone-900">{goalStats.total}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Completed</span>
                  <span className="font-semibold text-emerald-600">{goalStats.completed}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Pending</span>
                  <span className="font-semibold text-stone-900">{goalStats.pending}</span>
                </div>
                <div className="pt-4 border-t border-stone-100">
                  <h3 className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-2">By Category</h3>
                  <div className="space-y-2">
                    {Object.entries(goalStats.byCategory).map(([cat, count]) => (
                      <div key={cat} className="flex items-center justify-between text-sm">
                        <span className="text-stone-600 capitalize">{cat}</span>
                        <span className="font-semibold text-stone-900">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tasks' && taskStats && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Task Overview</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Total Tasks</span>
                  <span className="font-semibold text-stone-900">{taskStats.total}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Completed</span>
                  <span className="font-semibold text-emerald-600">{taskStats.completed}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">Pending</span>
                  <span className="font-semibold text-stone-900">{taskStats.pending}</span>
                </div>
                <div className="pt-4 border-t border-stone-100">
                  <h3 className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-2">By Priority</h3>
                  <div className="space-y-2">
                    {Object.entries(taskStats.byPriority).map(([prior, count]) => (
                      <div key={prior} className="flex items-center justify-between text-sm">
                        <span className="text-stone-600 capitalize">{prior}</span>
                        <span className="font-semibold text-stone-900">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-blue-50 rounded-xl border border-blue-100 p-6">
            <h3 className="font-serif text-lg font-semibold text-blue-900 mb-2">Quick Actions</h3>
            {activeTab === 'goals' ? (
              <button
                onClick={handleCreateGoal}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Create Goal
              </button>
            ) : (
              <button
                onClick={handleCreateTask}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Add Task
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'goals' ? (
            <>
              {/* Create goal form */}
              <div className="bg-white rounded-xl border border-stone-200 p-6">
                <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Create New Goal</h2>
                <div className="space-y-4">
                  <div>
                    <label className="label">Goal Title</label>
                    <input
                      type="text"
                      value={newGoal.title}
                      onChange={e => setNewGoal(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. Improve Mathematics from 55% to 70%"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Description (optional)</label>
                    <textarea
                      value={newGoal.description}
                      onChange={e => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Details about how you'll achieve this goal..."
                      className="input"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="label">Current Level</label>
                      <input
                        type="text"
                        value={newGoal.current_level}
                        onChange={e => setNewGoal(prev => ({ ...prev, current_level: e.target.value }))}
                        placeholder="e.g. 55%"
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label">Target Level</label>
                      <input
                        type="text"
                        value={newGoal.target_level}
                        onChange={e => setNewGoal(prev => ({ ...prev, target_level: e.target.value }))}
                        placeholder="e.g. 70%"
                        className="input"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">Target Date</label>
                    <input
                      type="date"
                      value={newGoal.target_date}
                      onChange={e => setNewGoal(prev => ({ ...prev, target_date: e.target.value }))}
                      className="input"
                    />
                  </div>
                  <button
                    onClick={handleCreateGoal}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <Plus size={18} />
                    Create Goal
                  </button>
                </div>
              </div>

              {/* Goals list */}
              <div className="space-y-4">
                {goals.length === 0 ? (
                  <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
                    <Target size={64} className="mx-auto mb-4 text-stone-300" />
                    <h3 className="text-lg font-semibold text-stone-700">No goals yet</h3>
                    <p className="text-stone-500 mt-2">Create your first academic goal above</p>
                  </div>
                ) : (
                  goals.map(goal => (
                    <div key={goal.id} className={`bg-white rounded-xl border p-6 transition-colors ${
                      goal.completed ? 'bg-emerald-50 border-emerald-100' : ''
                    }`}>
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => handleToggleGoal(goal.id, goal.completed)}
                          className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                            goal.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-stone-300 hover:border-emerald-500'
                          }`}
                        >
                          {goal.completed && <CheckCircle size={14} />}
                        </button>
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <h3 className={`font-medium text-lg ${goal.completed ? 'text-emerald-900 line-through' : 'text-stone-900'}`}>
                              {goal.title}
                            </h3>
                            <button
                              onClick={() => handleDeleteGoal(goal.id)}
                              className="text-stone-400 hover:text-rose-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                          {goal.description && (
                            <p className="text-stone-600 mt-1">{goal.description}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-stone-500">
                            {goal.current_level && (
                              <span className="flex items-center gap-1">
                                <RefreshCw size={12} />
                                {goal.current_level} → {goal.target_level}
                              </span>
                            )}
                            {goal.target_date && (
                              <span className={`flex items-center gap-1 ${
                                new Date(goal.target_date) < new Date() && !goal.completed ? 'text-rose-600' : ''
                              }`}>
                                <Clock size={12} />
                                {new Date(goal.target_date).toLocaleDateString()}
                              </span>
                            )}
                            {goal.category && (
                              <span className="bg-stone-100 px-2 py-0.5 rounded text-xs">
                                {goal.category}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              {/* Tasks list */}
              <div className="space-y-4">
                {tasks.length === 0 ? (
                  <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
                    <AlertCircle size={64} className="mx-auto mb-4 text-stone-300" />
                    <h3 className="text-lg font-semibold text-stone-700">No tasks yet</h3>
                    <p className="text-stone-500 mt-2">Create your first pathway task above</p>
                  </div>
                ) : (
                  tasks.map(task => (
                    <div key={task.id} className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <button
                              onClick={() => handleToggleTaskStatus(task.id, task.status === 'completed' ? 'pending' : 'completed')}
                              className={`flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center ${
                                task.status === 'completed'
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-stone-300'
                              }`}
                            >
                              {task.status === 'completed' && <CheckCircle size={14} />}
                            </button>
                            <h3 className={`font-medium ${task.status === 'completed' ? 'text-stone-400 line-through' : 'text-stone-900'}`}>
                              {task.title}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 mt-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[task.priority || 'medium']}`}>
                              {task.priority}
                            </span>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[task.status || 'pending']}`}>
                              {task.status}
                            </span>
                            {task.due_date && (
                              <span className={`flex items-center gap-1 text-sm ${
                                new Date(task.due_date) < new Date() && task.status !== 'completed' ? 'text-rose-600' : 'text-stone-500'
                              }`}>
                                <Clock size={14} />
                                {new Date(task.due_date).toLocaleDateString()}
                              </span>
                            )}
                          </div>

                          {task.description && (
                            <p className="text-stone-600 mt-3">{task.description}</p>
                          )}

                          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-stone-100">
                            <button
                              onClick={() => handleToggleTaskStatus(task.id, task.status === 'pending' ? 'in_progress' : task.status === 'in_progress' ? 'pending' : 'pending')}
                              className="text-xs text-stone-500 hover:text-stone-700"
                            >
                              Update Status
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="text-xs text-stone-400 hover:text-rose-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

