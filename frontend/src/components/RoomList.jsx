/**
 * RoomList — Displays the list of chat rooms in the sidebar.
 * @param {Array} rooms - List of ChatRoom objects from API
 * @param {Object} activeRoom - Currently active room (or null)
 * @param {Function} onSelectRoom - Callback when a room is clicked
 */
export default function RoomList({ rooms, activeRoom, onSelectRoom }) {
  return (
    <div>
      {rooms.map(room => (
        <div
          key={room.id}
          id={`room-${room.id}`}
          className={`room-item ${activeRoom?.id === room.id ? 'active' : ''}`}
          onClick={() => onSelectRoom(room)}
          title={room.description}
        >
          <span className="room-hash">#</span>
          <span style={{ flex: 1 }}>{room.name}</span>
        </div>
      ))}

      {rooms.length === 0 && (
        <div style={{ padding: '8px 12px', color: 'var(--text-muted)', fontSize: 13 }}>
          No rooms available
        </div>
      )}
    </div>
  )
}
