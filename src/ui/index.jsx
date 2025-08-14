import React from 'react'

export const Card = ({ children, className='' }) => <div className={`card ${className}`}>{children}</div>
export const CardHeader = ({ children, className='' }) => <div className={`card-header ${className}`}>{children}</div>
export const CardContent = ({ children, className='' }) => <div className={`card-content ${className}`}>{children}</div>
export const CardTitle = ({ children, className='' }) => <h2 className={className}>{children}</h2>

export const Button = ({ children, onClick, title, className='' }) => (
  <button className={`btn ${className}`} onClick={onClick} title={title}>{children}</button>
)

export const Badge = ({ children, className='' }) => (
  <span className={`badge ${className}`}>{children}</span>
)

export const Input = ({ value, onChange, placeholder }) => (
  <input className='input' value={value} onChange={onChange} placeholder={placeholder} />
)

export const Textarea = ({ value, onChange, placeholder, rows=6 }) => (
  <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} />
)

export const Checkbox = ({ id, checked, onChange }) => (
  <input id={id} type='checkbox' checked={checked} onChange={onChange} />
)

export const Tabs = ({value, onValueChange, children}) => <div>{children}</div>
export const TabsList = ({children, className=''}) => <div className={`tabs ${className}`}>{children}</div>
export const TabsTrigger = ({value, active, onClick, children}) => (
  <button className={active ? 'active' : ''} onClick={onClick}>{children}</button>
)
export const TabsContent = ({active, children}) => active ? <div style={{marginTop: 12}}>{children}</div> : null
