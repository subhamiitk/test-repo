import Foundation

struct Cell: Identifiable {
    let id = UUID()
    let row: Int
    let column: Int
    var isMine: Bool = false
    var isRevealed: Bool = false
    var isFlagged: Bool = false
    var adjacentMines: Int = 0

    var displayState: CellDisplayState {
        if isFlagged {
            return .flagged
        } else if !isRevealed {
            return .hidden
        } else if isMine {
            return .mine
        } else if adjacentMines > 0 {
            return .number(adjacentMines)
        } else {
            return .empty
        }
    }
}

enum CellDisplayState: Equatable {
    case hidden
    case flagged
    case mine
    case empty
    case number(Int)
}
