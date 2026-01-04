import SwiftUI

struct DifficultyPickerView: View {
    @Binding var selectedDifficulty: Difficulty
    let onChange: (Difficulty) -> Void

    var body: some View {
        Picker("Difficulty", selection: $selectedDifficulty) {
            ForEach(Difficulty.allCases) { difficulty in
                Text(difficulty.rawValue).tag(difficulty)
            }
        }
        .pickerStyle(.segmented)
        .onChange(of: selectedDifficulty) { _, newValue in
            onChange(newValue)
        }
    }
}

#Preview {
    DifficultyPickerView(
        selectedDifficulty: .constant(.easy),
        onChange: { _ in }
    )
    .padding()
}
