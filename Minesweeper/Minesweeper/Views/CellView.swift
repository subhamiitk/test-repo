import SwiftUI

struct CellView: View {
    let cell: Cell
    let cellSize: CGFloat
    let gameState: GameState
    let onTap: () -> Void
    let onLongPress: () -> Void

    var body: some View {
        Button(action: onTap) {
            ZStack {
                // Background
                RoundedRectangle(cornerRadius: 4)
                    .fill(backgroundColor)
                    .overlay(
                        RoundedRectangle(cornerRadius: 4)
                            .stroke(Color.gray.opacity(0.3), lineWidth: 1)
                    )

                // Content
                cellContent
            }
        }
        .buttonStyle(PlainButtonStyle())
        .frame(width: cellSize, height: cellSize)
        .simultaneousGesture(
            LongPressGesture(minimumDuration: 0.3)
                .onEnded { _ in
                    onLongPress()
                }
        )
    }

    private var backgroundColor: Color {
        switch cell.displayState {
        case .hidden:
            return Color.blue.opacity(0.6)
        case .flagged:
            return Color.blue.opacity(0.6)
        case .mine:
            return Color.red.opacity(0.8)
        case .empty, .number:
            return Color.gray.opacity(0.2)
        }
    }

    @ViewBuilder
    private var cellContent: some View {
        switch cell.displayState {
        case .hidden:
            EmptyView()
        case .flagged:
            Image(systemName: "flag.fill")
                .foregroundColor(.red)
                .font(.system(size: cellSize * 0.5))
        case .mine:
            Image(systemName: "circle.fill")
                .foregroundColor(.black)
                .font(.system(size: cellSize * 0.5))
        case .empty:
            EmptyView()
        case .number(let count):
            Text("\(count)")
                .font(.system(size: cellSize * 0.6, weight: .bold, design: .rounded))
                .foregroundColor(numberColor(for: count))
        }
    }

    private func numberColor(for count: Int) -> Color {
        switch count {
        case 1: return .blue
        case 2: return .green
        case 3: return .red
        case 4: return .purple
        case 5: return .orange
        case 6: return .cyan
        case 7: return .black
        case 8: return .gray
        default: return .black
        }
    }
}

#Preview {
    HStack {
        CellView(
            cell: Cell(row: 0, column: 0),
            cellSize: 40,
            gameState: .playing,
            onTap: {},
            onLongPress: {}
        )
        CellView(
            cell: {
                var cell = Cell(row: 0, column: 1)
                cell.isRevealed = true
                cell.adjacentMines = 3
                return cell
            }(),
            cellSize: 40,
            gameState: .playing,
            onTap: {},
            onLongPress: {}
        )
        CellView(
            cell: {
                var cell = Cell(row: 0, column: 2)
                cell.isFlagged = true
                return cell
            }(),
            cellSize: 40,
            gameState: .playing,
            onTap: {},
            onLongPress: {}
        )
    }
    .padding()
}
