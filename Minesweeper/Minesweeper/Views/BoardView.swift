import SwiftUI

struct BoardView: View {
    @ObservedObject var viewModel: GameViewModel

    var body: some View {
        GeometryReader { geometry in
            let cellSize = calculateCellSize(for: geometry.size)

            VStack(spacing: 2) {
                ForEach(0..<viewModel.board.rows, id: \.self) { row in
                    HStack(spacing: 2) {
                        ForEach(0..<viewModel.board.columns, id: \.self) { column in
                            CellView(
                                cell: viewModel.board.cells[row][column],
                                cellSize: cellSize,
                                gameState: viewModel.gameState,
                                onTap: {
                                    viewModel.handleCellTap(row: row, column: column)
                                },
                                onLongPress: {
                                    viewModel.handleCellLongPress(row: row, column: column)
                                }
                            )
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    private func calculateCellSize(for size: CGSize) -> CGFloat {
        let horizontalSpace = size.width - CGFloat(viewModel.board.columns - 1) * 2
        let verticalSpace = size.height - CGFloat(viewModel.board.rows - 1) * 2

        let maxCellWidth = horizontalSpace / CGFloat(viewModel.board.columns)
        let maxCellHeight = verticalSpace / CGFloat(viewModel.board.rows)

        return min(maxCellWidth, maxCellHeight, 50)
    }
}

#Preview {
    BoardView(viewModel: GameViewModel(difficulty: .easy))
        .padding()
}
