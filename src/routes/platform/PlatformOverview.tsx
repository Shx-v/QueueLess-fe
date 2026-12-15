import { Link } from 'react-router'
import { Badge, Card, Loading } from '../../components/ui'
import { usePlatformOverview } from '../../queries/hooks'

/** PLAT-04: aggregate counts only, no visitor names or contact details. */
export function PlatformOverview() {
  const { data, isPending } = usePlatformOverview()
  if (isPending || !data) return <Loading />

  const active = data.orgs.filter((o) => o.status === 'ACTIVE').length
  const tokensToday = data.orgs.reduce((n, o) => n + o.tokensToday, 0)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Platform</h1>
        <p className="mt-1 text-slate-600">Health and usage across all organisations</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Organisations" value={`${active} active · ${data.orgs.length - active} suspended`} />
        <Stat label="Tokens today" value={tokensToday} />
        <Stat label="Live streams" value={data.activeStreams} />
        <Stat label="Server errors / min" value={data.errorsPerMinute} />
      </div>

      <Card>
        <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Organisations
        </h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="px-5 py-2 font-medium">Name</th>
              <th className="px-2 py-2 font-medium">Slug</th>
              <th className="px-2 py-2 font-medium">Status</th>
              <th className="px-2 py-2 text-right font-medium">Tokens today</th>
              <th className="px-5 py-2 text-right font-medium">Last 30 days</th>
            </tr>
          </thead>
          <tbody>
            {data.orgs.map((o) => (
              <tr key={o.id} className="border-t border-slate-100">
                <td className="px-5 py-3 font-medium">{o.name}</td>
                <td className="px-2 py-3">
                  <Link to={`/o/${o.slug}`} className="font-mono text-xs text-brand-700 hover:underline">
                    /o/{o.slug}
                  </Link>
                </td>
                <td className="px-2 py-3">
                  <Badge tone={o.status === 'ACTIVE' ? 'green' : 'red'}>{o.status.toLowerCase()}</Badge>
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{o.tokensToday}</td>
                <td className="px-5 py-3 text-right tabular-nums">{o.tokens30d.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </Card>
  )
}
