import { ReactNode, DragEvent, MouseEvent } from "react"

export interface ListItemProps {
  leading?: ReactNode,
  leadingSpace?: number, // 用于调整 leading 元素与左侧的间距
  children: ReactNode,
  trailing?: ReactNode,
  onClick?: () => void,
  className?: string,
  onDragStart?: (e: DragEvent) => void,
  onDragEnd?: (e: DragEvent) => void,
  onDragOver?: (e: DragEvent) => void,
  onDrop?: (e: DragEvent) => void,
  draggable?: boolean,
  onMouseDown?: (e: MouseEvent) => void,
  onMouseUp?: (e: MouseEvent) => void,
  onMouseEnter?: (e: MouseEvent) => void,
  onMouseLeave?: (e: MouseEvent) => void,
  /** Data attribute for global mouse event target detection */
  dataPath?: string,
  /** Data attribute for global mouse event target detection */
  dataType?: string,
}

export function ListItem({ leading, leadingSpace, children, trailing, onClick, className, onDragStart, onDragEnd, onDragOver, onDrop, draggable, onMouseDown, onMouseUp, onMouseEnter, onMouseLeave, dataPath, dataType }: ListItemProps) {
  return (
    <button
      data-path={dataPath}
      data-type={dataType}
      onClick={onClick}
      className={`flex px-2 py-1 ${(className ?? "")} w-full ${draggable ? 'cursor-grab' : ''}`}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      draggable={draggable || false}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="flex-shrink-0 self-center h-full" style={{ paddingLeft: leadingSpace ?? 0 }}>
        {leading}
      </div>

      {/* <div style={{ width: 20 * props.depth }}></div>
      {fileIcon} */}

      <div className="ml-0.5 select-none text-sm text-ellipsis text-left text-nowrap line-clamp-1 break-all">
        {children}
      </div>

      <div className="flex-1"></div>

      {trailing}
    </button>
  )
}