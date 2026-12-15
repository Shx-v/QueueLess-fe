import { Badge, Card, Loading } from '../../components/ui'
import { formatMinutes } from '../../hooks/useNow'
import { useCounters, useOrg, useOrgOverview, useServices } from '../../queries/hooks'
import { useQueueStream } from '../../queries/useQueueStream'


/** ANL-01: live operations overview, plus read-only setup lists (ORG-01, ORG-02). */
export function OrgOverview({ slug }: { slug: string }) {
  useQueueStream(slug)
  const org = useOrg(slug)
  const overview = useOrgOverview(slug)
  const services = useServices(slug)
  const counters = useCounters(slug)

  if (overview.isPending || org.isPending) return <Loading />

  const totals = (overview.data ?? []).reduce(
    (acc, s) => ({
      waiting: acc.waiting + s.waiting,
      served: acc.served + s.servedToday,
      longest: Math.max(acc.longest, s.longestWaitMinutes),
    }),
    { waiting: 0, served: 0, longest: 0 },
  )
  const openCounters = counters.data?.filter((c) => c.status === 'OPEN').length ?? 0

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{org.data?.name}</h1>
        <p className="mt-1 text-slate-600">Live operations</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Waiting now" value={totals.waiting} />
        <Stat label="Longest current wait" value={formatMinutes(totals.longest)} />
        <Stat label="Counters open" value={`${openCounters} of ${counters.data?.length ?? 0}`} />
        <Stat label="Served today" value={totals.served} />
      </div>

      <Card>
        <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          By service
        </h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="px-5 py-2 font-medium">Service</th>
              <th className="px-2 py-2 text-right font-medium">Waiting</th>
              <th className="px-2 py-2 text-right font-medium">Longest wait</th>
              <th className="px-2 py-2 text-right font-medium">Counters open</th>
              <th className="px-2 py-2 text-right font-medium">Avg service</th>
              <th className="px-5 py-2 text-right font-medium">Served today</th>
            </tr>
          </thead>
          <tbody>
            {overview.data?.map((s) => (
              <tr key={s.service.id} className="border-t border-slate-100">
                <td className="px-5 py-3">
                  <span className="font-medium">{s.service.name}</span>
                  {s.service.status !== 'OPEN' && (
                    <span className="ml-2">
                      <Badge tone="amber">{s.service.status.toLowerCase()}</Badge>
                    </span>
                  )}
                  {s.openCounters === 0 && s.waiting > 0 && (
                    <span className="ml-2">
                      <Badge tone="red">no counter open</Badge>
                    </span>
                  )}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{s.waiting}</td>
                <td className="px-2 py-3 text-right tabular-nums">{formatMinutes(s.longestWaitMinutes)}</td>
                <td className="px-2 py-3 text-right tabular-nums">{s.openCounters}</td>
                <td className="px-2 py-3 text-right tabular-nums">{s.service.avgServiceMinutes.toFixed(1)} min</td>
                <td className="px-5 py-3 text-right tabular-nums">{s.servedToday}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Services
          </h2>
          <ul className="divide-y divide-slate-100">
            {services.data?.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span>
                  <span className="mr-2 inline-grid size-6 place-items-center rounded bg-slate-100 font-mono text-xs font-semibold">
                    {s.prefix}
                  </span>
                  {s.name}
                </span>
                <span className="text-slate-500">default {s.defaultServiceMinutes} min</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Counters
          </h2>
          <ul className="divide-y divide-slate-100">
            {counters.data?.map((c) => (
              <li key={c.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span>{c.name}</span>
                {c.heldBy ? <Badge tone="green">{c.heldBy}</Badge> : <Badge>Closed</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </Card>
  )
}
