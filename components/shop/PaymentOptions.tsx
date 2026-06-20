"use client"
import { useState } from 'react'

export function PaymentOptions({ onSelect }: { onSelect: (method: string) => void }) {
  const methods = [
    { id: 'vodafone', name: 'فودافون كاش', number: '01012345678' },
    { id: 'etisalat', name: 'اتصالات كاش', number: '01112345678' },
    { id: 'orange', name: 'أورنج كاش', number: '01212345678' }
  ]

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-lg">اختر وسيلة الدفع:</h3>
      {methods.map((m) => (
        <div 
          key={m.id} 
          onClick={() => onSelect(m.id)}
          className="p-4 border rounded-lg cursor-pointer hover:border-primary transition-all"
        >
          <div className="flex justify-between items-center">
            <span className="font-semibold">{m.name}</span>
            <span className="text-primary font-mono">{m.number}</span>
          </div>
        </div>
      ))}
    </div>
  )
}