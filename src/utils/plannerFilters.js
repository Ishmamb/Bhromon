export function plannerDistrictOptions(districts, divisionId = 'all', lang = 'en') {
    const label = district => lang === 'bn' ? district.nameBn || district.name : district.name;
    return districts
        .filter(district => divisionId === 'all' || district.divisionId === divisionId)
        .sort((a, b) => label(a).localeCompare(label(b), lang));
}

export function filterPlannerDestinations(destinations, districts, divisionId = 'all', districtId = 'all') {
    const districtIds = new Set(plannerDistrictOptions(districts, divisionId).map(district => district.id));
    return destinations.filter(destination =>
        (divisionId === 'all' || districtIds.has(destination.districtId)) &&
        (districtId === 'all' || destination.districtId === districtId));
}
