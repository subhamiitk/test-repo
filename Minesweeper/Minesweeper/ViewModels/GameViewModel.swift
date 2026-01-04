import Foundation
import Combine

class GameViewModel: ObservableObject {
    @Published var board: Board
    @Published var gameState: GameState = .ready
    @Published var difficulty: Difficulty
    @Published var elapsedTime: Int = 0
    @Published var flagMode: Bool = false

    private var timer: Timer?
    private var minesPlaced = false

    init(difficulty: Difficulty = .easy) {
        self.difficulty = difficulty
        self.board = Board(
            rows: difficulty.rows,
            columns: difficulty.columns,
            mineCount: difficulty.mineCount
        )
    }

    var remainingFlags: Int {
        board.mineCount - board.flaggedCount
    }

    func newGame() {
        stopTimer()
        minesPlaced = false
        gameState = .ready
        elapsedTime = 0
        flagMode = false
        board = Board(
            rows: difficulty.rows,
            columns: difficulty.columns,
            mineCount: difficulty.mineCount
        )
    }

    func changeDifficulty(_ newDifficulty: Difficulty) {
        difficulty = newDifficulty
        newGame()
    }

    func handleCellTap(row: Int, column: Int) {
        guard gameState == .ready || gameState == .playing else { return }

        if flagMode {
            toggleFlag(row: row, column: column)
        } else {
            revealCell(row: row, column: column)
        }
    }

    func handleCellLongPress(row: Int, column: Int) {
        guard gameState == .ready || gameState == .playing else { return }
        toggleFlag(row: row, column: column)
    }

    private func revealCell(row: Int, column: Int) {
        guard !board.cells[row][column].isRevealed &&
              !board.cells[row][column].isFlagged else { return }

        // First click - place mines and start timer
        if !minesPlaced {
            board.placeMines(excludingRow: row, excludingColumn: column)
            minesPlaced = true
            gameState = .playing
            startTimer()
        }

        // Check if mine
        if board.cells[row][column].isMine {
            board.cells[row][column].isRevealed = true
            gameOver()
            return
        }

        // Reveal cell using flood fill for empty cells
        floodReveal(row: row, column: column)

        // Check win condition
        checkWinCondition()
    }

    private func floodReveal(row: Int, column: Int) {
        guard row >= 0 && row < board.rows &&
              column >= 0 && column < board.columns &&
              !board.cells[row][column].isRevealed &&
              !board.cells[row][column].isFlagged &&
              !board.cells[row][column].isMine else { return }

        board.cells[row][column].isRevealed = true

        // If empty cell, reveal neighbors
        if board.cells[row][column].adjacentMines == 0 {
            for neighbor in board.getNeighbors(row: row, column: column) {
                floodReveal(row: neighbor.0, column: neighbor.1)
            }
        }
    }

    private func toggleFlag(row: Int, column: Int) {
        guard !board.cells[row][column].isRevealed else { return }

        if gameState == .ready {
            gameState = .playing
            startTimer()
        }

        board.cells[row][column].isFlagged.toggle()
    }

    private func checkWinCondition() {
        if board.revealedCount == board.nonMineCount {
            gameState = .won
            stopTimer()
        }
    }

    private func gameOver() {
        gameState = .lost
        stopTimer()
        revealAllMines()
    }

    private func revealAllMines() {
        for row in 0..<board.rows {
            for column in 0..<board.columns {
                if board.cells[row][column].isMine {
                    board.cells[row][column].isRevealed = true
                }
            }
        }
    }

    private func startTimer() {
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            self?.elapsedTime += 1
        }
    }

    private func stopTimer() {
        timer?.invalidate()
        timer = nil
    }

    func formattedTime() -> String {
        let minutes = elapsedTime / 60
        let seconds = elapsedTime % 60
        return String(format: "%02d:%02d", minutes, seconds)
    }
}
