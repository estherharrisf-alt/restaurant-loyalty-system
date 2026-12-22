'use client' // Replaces the root layout when it fails, so it brings its own document and styles.

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'system-ui, sans-serif',
          background: '#F6F8F7',
          color: '#0E1514',
        }}
      >
        <main style={{ maxWidth: 380, padding: 24, display: 'grid', gap: 16 }}>
          <h1 style={{ margin: 0, fontSize: 26 }}>Something went wrong</h1>
          <p style={{ margin: 0, color: '#566563', lineHeight: 1.5 }}>
            The demo couldn&apos;t load. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 52,
              border: 0,
              borderRadius: 14,
              background: '#2DD4BF',
              color: '#04211F',
              fontSize: 16,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
