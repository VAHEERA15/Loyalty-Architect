import { NavLink, useParams } from 'react-router-dom'
import { Settings, Users, Gift, Megaphone, BarChart3, PlayCircle, Star, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

const tabs = [
  { path: 'rules', icon: Settings, label: 'Points Rules' },
  { path: 'tiers', icon: Star, label: 'Tiers' },
  { path: 'rewards', icon: Gift, label: 'Rewards' },
  { path: 'campaigns', icon: Megaphone, label: 'Campaigns' },
  { path: 'customers', icon: Users, label: 'Customers' },
  { path: 'simulation', icon: PlayCircle, label: 'Simulation' },
  { path: 'analytics', icon: BarChart3, label: 'Analytics' },
]

export default function ProgramNav({ program }) {
  const { programId } = useParams()
  const navigate = useNavigate()

  return (
    <div className="bg-white border-b border-gray-200 px-6">
      <div className="flex items-center gap-4 pt-4 pb-0">
        <button
          onClick={() => navigate('/programs')}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-bold text-lg text-gray-900">{program?.program_name || 'Program'}</h1>
          <span className={clsx(
            'text-xs px-2 py-0.5 rounded-full font-medium',
            program?.status === 'active' ? 'bg-green-100 text-green-700' :
            program?.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
            'bg-gray-100 text-gray-600'
          )}>
            {program?.status || 'draft'}
          </span>
        </div>
      </div>
      <div className="flex gap-1 mt-3 overflow-x-auto">
        {tabs.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={`/programs/${programId}/${path}`}
            className={({ isActive }) => clsx(
              'flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors',
              isActive
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </div>
    </div>
  )
}
