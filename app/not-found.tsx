import React from 'react'
import Link from 'next/link'

export default function NotFound() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#111310',
        color: '#E8E4DF',
        padding: 24,
        textAlign: 'center',
        fontFamily: 'var(--font-cairo), system-ui, sans-serif',
      }}
    >
      <div style={{ fontSize: 64, marginBottom: 16 }}>🕵️</div>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#D4944A', marginBottom: 8 }}>404</h1>
      <p style={{ fontSize: 16, color: '#9CA3AF', marginBottom: 4 }}>الصفحة غير موجودة</p>
      <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 28 }}>Page not found</p>
      <Link
        href="/"
        style={{
          padding: '12px 28px',
          background: 'linear-gradient(135deg, #D97706, #D4944A)',
          color: '#000',
          borderRadius: 12,
          fontSize: 14,
          fontWeight: 700,
          textDecoration: 'none',
          letterSpacing: '0.03em',
        }}
      >
        🏠 العودة للرئيسية
      </Link>
    </div>
  )
}
