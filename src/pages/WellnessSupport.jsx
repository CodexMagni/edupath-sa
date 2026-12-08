import { useState, useEffect } from 'react'
import { BookOpen, Clock, Heart, Users, Phone, Mail, AlertCircle, ChevronRight, Search } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFundingOpportunities, getSavedFunding, saveFunding, unsaveFunding, isFundingSaved } from '../lib/fundingApi'
import toast from 'react-hot-toast'
import { useI18n } from '../context/I18nContext'

const STUDY_RESOURCES = [
  {
    id: 1,
    title: 'Study Skills Guide',
    description: 'Effective study techniques for university success',
    category: 'study',
    url: '#'
  },
  {
    id: 2,
    title: 'Time Management Tips',
    description: 'Balancing studies, work, and personal life',
    category: 'study',
    url: '#'
  },
  {
    id: 3,
    title: 'Exam Preparation',
    description: 'Strategies for successful exam performance',
    category: 'study',
    url: '#'
  }
]

const TIME_MANAGEMENT = [
  {
    id: 1,
    title: 'Create a Study Schedule',
    description: 'Plan your week in advance to stay organized',
    category: 'time'
  },
  {
    id: 2,
    title: 'Use the Pomodoro Technique',
    description: '25 minutes focused work + 5 minute break',
    category: 'time'
  },
  {
    id: 3,
    title: 'Prioritize Tasks',
    description: 'Focus on high-impact activities first',
    category: 'time'
  }
]

const ACADEMIC_SUPPORT = [
  {
    id: 1,
    title: 'Tutoring Services',
    description: 'Free peer tutoring for challenging subjects',
    category: 'academic',
    contact: 'tutoring@university.ac.za'
  },
  {
    id: 2,
    title: 'Writing Center',
    description: 'Help with academic writing and assignments',
    category: 'academic',
    contact: 'writing@university.ac.za'
  },
  {
    id: 3,
    title: 'Study Groups',
    description: 'Join or form study groups with classmates',
    category: 'academic',
    contact: 'groups@university.ac.za'
  }
]

const WELLBEING_RESOURCES = [
  {
    id: 1,
    title: 'Counselling Services',
    description: 'Free confidential counselling for students',
    category: 'wellbeing',
    phone: '0800 123 4567',
    email: 'counselling@university.ac.za'
  },
  {
    id: 2,
    title: 'Mental Health Resources',
    description: 'Self-help guides and crisis support',
    category: 'wellbeing',
    phone: '0800 456 7890'
  },
  {
    id: 3,
    title: 'Wellness Workshops',
    description: 'Monthly workshops on stress management',
    category: 'wellbeing',
    email: 'wellness@university.ac.za'
  }
]

const SUPPORT_CONTACTS = [
  {
    id: 1,
    name: 'Student Affairs',
    description: 'General student support and inquiries',
    phone: '021 123 4567',
    email: 'studentaffairs@university.ac.za',
    hours: 'Mon-Fri 8am-5pm'
  },
  {
    id: 2,
    name: 'Academic Advising',
    description: 'Course selection and academic planning',
    phone: '021 123 4568',
    email: 'advising@university.ac.za',
    hours: 'Mon-Fri 9am-4pm'
  },
  {
    id: 3,
    name: 'Financial Aid Office',
    description: 'Bursaries, scholarships, and NSFAS',
    phone: '021 123 4569',
    email: 'financialaid@university.ac.za',
    hours: 'Mon-Fri 8am-4pm'
  },
  {
    id: 4,
    name: 'Career Services',
    description: 'Career guidance and job placement',
    phone: '021 123 4570',
    email: 'careers@university.ac.za',
    hours: 'Mon-Fri 9am-5pm'
  }
]

export default function WellnessSupport() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [activeTab, setActiveTab] = useState('resources')
  const [searchTerm, setSearchTerm] = useState('')

  // Tab content
  const resources = STUDY_RESOURCES
  const timeManagement = TIME_MANAGEMENT
  const academicSupport = ACADEMIC_SUPPORT
  const wellbeing = WELLBEING_RESOURCES
  const contacts = SUPPORT_CONTACTS

  const filteredResources = resources.filter(r =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('wellness')}</p>
        <h1 className="page-title">{tr('student_support')}</h1>
        <p className="page-sub">{tr('student_support_subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-4 border-b border-stone-300">
        <button
          onClick={() => setActiveTab('resources')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'resources'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <BookOpen size={16} className="inline mr-2" />
          Study Resources
        </button>
        <button
          onClick={() => setActiveTab('time')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'time'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Clock size={16} className="inline mr-2" />
          Time Management
        </button>
        <button
          onClick={() => setActiveTab('academic')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'academic'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Users size={16} className="inline mr-2" />
          Academic Support
        </button>
        <button
          onClick={() => setActiveTab('wellbeing')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'wellbeing'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Heart size={16} className="inline mr-2" />
          Wellbeing
        </button>
        <button
          onClick={() => setActiveTab('contacts')}
          className={`pb-3 px-4 text-sm font-medium transition-colors ${
            activeTab === 'contacts'
              ? 'border-b-2 border-ink text-ink'
              : 'border-b-2 border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Phone size={16} className="inline mr-2" />
          Support Contacts
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Search and filter */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Find Resources</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input
                type="text"
                placeholder="Search resources..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>

            {activeTab === 'resources' && (
              <div className="mt-6 space-y-3">
                <h3 className="text-xs font-medium text-stone-500 uppercase tracking-wider">Categories</h3>
                <div className="space-y-2">
                  {['study', 'time', 'academic', 'wellbeing'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSearchTerm(cat)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                        searchTerm === cat
                          ? 'bg-stone-100 text-stone-900'
                          : 'hover:bg-stone-50 text-stone-600'
                      }`}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Important notices */}
          <div className="bg-amber-50 rounded-xl border border-amber-100 p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <h3 className="font-semibold text-amber-900">Important</h3>
                <p className="text-sm text-amber-800 mt-1">
                  Academic deadlines are approaching. Make sure to plan your time effectively and seek support early.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'resources' && (
            <div className="space-y-4">
              {filteredResources.map(resource => (
                <div key={resource.id} className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="bg-blue-100 p-3 rounded-lg">
                      <BookOpen className="text-blue-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif text-lg font-semibold text-stone-900">{resource.title}</h3>
                      <p className="text-stone-600 mt-2">{resource.description}</p>
                      <a
                        href={resource.url}
                        className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 mt-3"
                      >
                        Access Resource <ChevronRight size={14} />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
              {filteredResources.length === 0 && (
                <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
                  <Search size={64} className="mx-auto mb-4 text-stone-300" />
                  <h3 className="text-lg font-semibold text-stone-700">No resources found</h3>
                  <p className="text-stone-500 mt-2">Try a different search term</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'time' && (
            <div className="space-y-4">
              {timeManagement.map(item => (
                <div key={item.id} className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="bg-amber-100 p-3 rounded-lg">
                      <Clock className="text-amber-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif text-lg font-semibold text-stone-900">{item.title}</h3>
                      <p className="text-stone-600 mt-2">{item.description}</p>
                      <div className="mt-4 p-4 bg-amber-50 rounded-lg">
                        <h4 className="text-sm font-medium text-amber-900 mb-2">Quick Tip</h4>
                        <p className="text-sm text-amber-800">
                          {item.title === 'Create a Study Schedule' && 'Block 2-hour study sessions with 15-minute breaks. Consistency is key!'}
                          {item.title === 'Use the Pomodoro Technique' && 'Work for 25 minutes, then take a 5-minute break. After 4 cycles, take a longer break.'}
                          {item.title === 'Prioritize Tasks' && 'Use the Eisenhower Matrix: urgent/important, important/not urgent, etc.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'academic' && (
            <div className="space-y-4">
              {academicSupport.map(item => (
                <div key={item.id} className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="bg-purple-100 p-3 rounded-lg">
                      <Users className="text-purple-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif text-lg font-semibold text-stone-900">{item.title}</h3>
                      <p className="text-stone-600 mt-2">{item.description}</p>
                      {item.contact && (
                        <a
                          href={`mailto:${item.contact}`}
                          className="inline-flex items-center text-sm text-purple-600 hover:text-purple-700 mt-3"
                        >
                          {item.contact} <ChevronRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'wellbeing' && (
            <div className="space-y-4">
              {wellbeing.map(item => (
                <div key={item.id} className="bg-white rounded-xl border border-stone-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="bg-rose-100 p-3 rounded-lg">
                      <Heart className="text-rose-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif text-lg font-semibold text-stone-900">{item.title}</h3>
                      <p className="text-stone-600 mt-2">{item.description}</p>
                      {item.phone && (
                        <a
                          href={`tel:${item.phone}`}
                          className="inline-flex items-center text-sm text-rose-600 hover:text-rose-700 mt-2"
                        >
                          {item.phone} <ChevronRight size={14} />
                        </a>
                      )}
                      {item.email && (
                        <a
                          href={`mailto:${item.email}`}
                          className="inline-flex items-center text-sm text-rose-600 hover:text-rose-700 mt-2"
                        >
                          {item.email} <ChevronRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'contacts' && (
            <div className="space-y-4">
              {contacts.map(contact => (
                <div key={contact.id} className="bg-gradient-to-r from-stone-50 to-blue-50 rounded-xl border border-stone-200 p-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-stone-200 p-3 rounded-lg">
                      <Phone className="text-stone-600" size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif text-lg font-semibold text-stone-900">{contact.name}</h3>
                      <p className="text-stone-600 mt-2">{contact.description}</p>
                      <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                        <a
                          href={`tel:${contact.phone}`}
                          className="flex items-center text-stone-600 hover:text-stone-900"
                        >
                          <Phone size={14} className="mr-2" /> {contact.phone}
                        </a>
                        <a
                          href={`mailto:${contact.email}`}
                          className="flex items-center text-stone-600 hover:text-stone-900"
                        >
                          <Mail size={14} className="mr-2" /> {contact.email}
                        </a>
                      </div>
                      <p className="text-xs text-stone-400 mt-3">Hours: {contact.hours}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Crisis Support */}
      <div className="bg-rose-50 rounded-xl border border-rose-200 p-6">
        <div className="flex items-start gap-4">
          <AlertCircle className="text-rose-600 flex-shrink-0 mt-1" size={24} />
          <div>
            <h3 className="font-serif text-lg font-semibold text-rose-900 mb-2">Crisis Support</h3>
            <p className="text-rose-800 mb-4">
              If you or someone you know is in crisis, please contact the national crisis line immediately.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="tel:0800 123 4567"
                className="inline-flex items-center px-6 py-3 bg-rose-600 text-white rounded-lg font-medium"
              >
                <Phone size={20} className="mr-2" />
                0800 123 4567 (24/7)
              </a>
              <a
                href="https://www.sacfhs.org.za"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-6 py-3 bg-rose-600 text-white rounded-lg font-medium"
              >
                <Heart size={20} className="mr-2" />
                South African Depression and Anxiety Group
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}