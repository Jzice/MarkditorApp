import React from 'react'

interface DragPreviewProps {
  sourcePath: string
  targetPath: string
  isVisible: boolean
}

export function DragPreview({ sourcePath, targetPath, isVisible }: DragPreviewProps) {
  const sourceName = sourcePath.split('/').pop() || sourcePath
  const targetName = targetPath.split('/').pop() || targetPath
  
  if (!isVisible) return null
  
  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      <div className="absolute bg-blue-50 border-2 border-dashed border-blue-400 rounded p-2 shadow-lg">
        <div className="text-sm text-blue-600">
          <div>移动 {sourceName} 到</div>
          <div className="font-semibold">/{targetName}</div>
        </div>
      </div>
    </div>
  )
}