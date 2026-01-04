import SwiftUI

struct FlagModeToggle: View {
    @Binding var flagMode: Bool

    var body: some View {
        Button(action: {
            flagMode.toggle()
        }) {
            HStack {
                Image(systemName: flagMode ? "flag.fill" : "hand.tap")
                    .font(.title2)
                Text(flagMode ? "Flag Mode" : "Reveal Mode")
                    .fontWeight(.medium)
            }
            .foregroundColor(flagMode ? .red : .blue)
            .padding(.horizontal, 20)
            .padding(.vertical, 10)
            .background(
                RoundedRectangle(cornerRadius: 10)
                    .fill(flagMode ? Color.red.opacity(0.15) : Color.blue.opacity(0.15))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 10)
                    .stroke(flagMode ? Color.red : Color.blue, lineWidth: 2)
            )
        }
    }
}

#Preview {
    VStack {
        FlagModeToggle(flagMode: .constant(false))
        FlagModeToggle(flagMode: .constant(true))
    }
}
