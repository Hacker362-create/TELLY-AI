import React, { useEffect } from 'react'

export default function Toast({ message, onClose }: { message: string | null, onClose?: () => void }) {
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => onClose && onClose(), 3000)
    return () => clearTimeout(id)
  }, [message, onClose])

  if (!message) return null

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-black text-white px-4 py-2 rounded-md shadow-md z-50">
      {message}
    </div>
  )
}
