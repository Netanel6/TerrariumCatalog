import SwiftUI
import AdminDomain

/// Categories in their site order, with how many plants each has.
/// Rename, delete, add and reorder come with the categories writer (HANDOFF step 4).
struct CategoriesTabView: View {
    let snapshot: CatalogSnapshot

    var body: some View {
        let sorted = snapshot.categories.sorted { $0.order < $1.order }
        let counts = CatalogListing.plantCounts(snapshot.plants)
        NavigationStack {
            List {
                Section {
                    ForEach(Array(sorted.enumerated()), id: \.element.id) { index, category in
                        CategoryRow(position: index + 1, name: category.name, plantCount: counts[category.id] ?? 0)
                            .listRowBackground(AdminColor.card)
                            .listRowSeparatorTint(AdminColor.separator)
                    }
                    if sorted.isEmpty {
                        Text("אין עדיין קטגוריות.")
                            .font(AdminFont.regular(15))
                            .foregroundStyle(AdminColor.moss)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 40)
                            .listRowBackground(AdminColor.card)
                    }
                } header: {
                    Text("הסדר הוא סדר הסינון בראש הקטלוג. קטגוריה בלי צמחים מוסתרת באתר.")
                        .font(AdminFont.regular(13, relativeTo: .footnote))
                        .foregroundStyle(AdminColor.moss)
                        .textCase(nil)
                }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .background(AdminColor.paper)
            .navigationTitle("קטגוריות")
        }
    }
}

private struct CategoryRow: View {
    let position: Int
    let name: String
    let plantCount: Int

    var body: some View {
        HStack(spacing: 12) {
            Text("\(position)")
                .font(AdminFont.bold(13, relativeTo: .footnote))
                .foregroundStyle(AdminColor.primary)
                .frame(width: 28, height: 28)
                .background(AdminColor.sage, in: Circle())
                .accessibilityLabel("מקום \(position)")
            VStack(alignment: .leading, spacing: 2) {
                Text(name)
                    .font(AdminFont.bold(17, relativeTo: .headline))
                    .foregroundStyle(AdminColor.ink)
                    .lineLimit(1)
                Text(plantCount > 0 ? "\(plantCount) צמחים" : "אין צמחים · מוסתרת באתר")
                    .font(AdminFont.regular(13, relativeTo: .footnote))
                    .foregroundStyle(plantCount > 0 ? AdminColor.moss : AdminColor.warningText)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 64)
        .accessibilityElement(children: .combine)
    }
}
