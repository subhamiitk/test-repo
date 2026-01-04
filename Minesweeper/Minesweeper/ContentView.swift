import SwiftUI

struct ContentView: View {
    @StateObject private var viewModel = GameViewModel(difficulty: .easy)
    @State private var showGameOver = false

    var body: some View {
        ZStack {
            // Background
            Color(.systemGroupedBackground)
                .ignoresSafeArea()

            VStack(spacing: 20) {
                // Title
                Text("Minesweeper")
                    .font(.largeTitle)
                    .fontWeight(.bold)

                // Difficulty picker
                DifficultyPickerView(
                    selectedDifficulty: $viewModel.difficulty,
                    onChange: { difficulty in
                        viewModel.changeDifficulty(difficulty)
                        showGameOver = false
                    }
                )
                .padding(.horizontal)

                // Game header
                GameHeaderView(viewModel: viewModel) {
                    viewModel.newGame()
                    showGameOver = false
                }

                // Game board
                BoardView(viewModel: viewModel)
                    .padding(.horizontal)

                // Flag mode toggle
                FlagModeToggle(flagMode: $viewModel.flagMode)

                // Instructions
                Text("Tap to reveal • Long press or toggle Flag Mode to flag")
                    .font(.caption)
                    .foregroundColor(.secondary)
                    .padding(.bottom)
            }

            // Game over overlay
            if showGameOver {
                Color.black.opacity(0.4)
                    .ignoresSafeArea()
                    .onTapGesture {
                        showGameOver = false
                    }

                GameOverView(
                    gameState: viewModel.gameState,
                    time: viewModel.formattedTime(),
                    onPlayAgain: {
                        viewModel.newGame()
                        showGameOver = false
                    }
                )
                .transition(.scale.combined(with: .opacity))
            }
        }
        .animation(.easeInOut(duration: 0.3), value: showGameOver)
        .onChange(of: viewModel.gameState) { _, newState in
            if newState == .won || newState == .lost {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                    showGameOver = true
                }
            }
        }
    }
}

#Preview {
    ContentView()
}
