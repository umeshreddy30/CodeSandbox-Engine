// frontend/nextjs-app/app/layout.js
import './globals.css'

export const metadata = {
  title: 'Piston Clone',
  description: 'Remote Code Execution Engine',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}