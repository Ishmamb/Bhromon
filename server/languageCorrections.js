import { readFileSync } from 'node:fs';

// Use stable IDs and exact original text so this migration preserves later admin edits.
const release = 'catalogue-language-20261213-v1';
const allowed = {
    districts: ['name', 'nameBn', 'mainAttraction', 'mainAttractionBn', 'about', 'aboutBn'],
    destinations: ['name', 'nameBn', 'description', 'descriptionBn'],
    foods: ['name', 'nameBn', 'description', 'descriptionBn'],
};
const model = { districts: 'district', destinations: 'destination', foods: 'foodProduct' };

export async function refreshCatalogueLanguage(prisma) {
    const updates = JSON.parse(readFileSync(new URL('./data/language-corrections.json', import.meta.url), 'utf8'));
    await prisma.$transaction(async tx => {
        if (await tx.catalogMigration.findUnique({ where: { id: release } })) return;
        for (const { table, id, fields, expectedDescription } of updates) {
            const delegate = tx[model[table]];
            if (!delegate) continue;
            // Translate a food description only if the English text is still the known catalogue description.
            const translation = fields.descriptionBn;
            if (table === 'foods' && translation) {
                const description = fields.description?.value ?? expectedDescription;
                await delegate.updateMany({
                    where: { id, descriptionBn: translation.previous, description: { in: [expectedDescription, description] } },
                    data: { descriptionBn: translation.value },
                });
            }
            for (const [field, { previous, value }] of Object.entries(fields)) {
                if (!allowed[table].includes(field) || (table === 'foods' && field === 'descriptionBn')) continue;
                await delegate.updateMany({ where: { id, [field]: previous }, data: { [field]: value } });
            }
        }
        await tx.catalogMigration.create({ data: { id: release } });
    }, { timeout: 30000 });
}
