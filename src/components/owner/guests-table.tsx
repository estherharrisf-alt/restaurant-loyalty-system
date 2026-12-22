import Link from 'next/link'
import { formatRelative } from '@/lib/demo/clock'
import { offerStatus, ratingLabel, type GuestRow } from '@/lib/owner/stats'
import { NewBadge, td, th } from './parts'

/** The "Latest guests" table; `full` adds phone numbers and links for the Customers page. */
export function GuestsTable({
  rows,
  now,
  full = false,
}: {
  rows: GuestRow[]
  now: Date
  full?: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Guests, newest first</caption>
        <thead>
          <tr>
            <th scope="col" className={th}>
              Guest
            </th>
            {full && (
              <th scope="col" className={th}>
                Phone
              </th>
            )}
            <th scope="col" className={th}>
              Joined
            </th>
            <th scope="col" className={th}>
              Visits
            </th>
            <th scope="col" className={th}>
              Offer
            </th>
            <th scope="col" className={th}>
              Rating
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.guest.id} className={row.isNew ? 'bg-surface' : undefined}>
              <th scope="row" className={`${td} text-left font-normal`}>
                {full ? (
                  <Link
                    href={`/owner/customers/${row.guest.id}`}
                    className={`underline-offset-2 hover:underline ${row.isNew ? 'font-bold' : ''}`}
                  >
                    {row.guest.firstName}
                  </Link>
                ) : (
                  <span className={row.isNew ? 'font-bold' : ''}>{row.guest.firstName}</span>
                )}
                {row.isNew && <NewBadge />}
              </th>
              {full && <td className={`${td} text-muted`}>{row.guest.phone}</td>}
              <td className={td}>
                {formatRelative(row.guest.joinedAt, now)} · T{row.guest.tableNumber}
              </td>
              <td className={td}>{row.guest.visitCount}</td>
              <td className={td}>{offerStatus(row, now)}</td>
              <td className={td}>{ratingLabel(row.latestRating)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
