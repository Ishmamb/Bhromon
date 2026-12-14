import * as XLSX from 'xlsx';
import { db } from '../db.js';

export function registerExportRoutes(app) {
    // --- EXCEL (.XLSX) EXPORT ENDPOINTS ---
    app.get('/api/export/destinations.xlsx', (_req, res) => {
        const wb = XLSX.utils.book_new();
        const rows = db.destinations.filter(d => d.published).map((d) => {
            const dist = db.districts.find((x) => x.id === d.districtId);
            return {
                'ID': d.id,
                'Name': d.name,
                'Bengali Name': d.nameBn || '',
                'District': dist?.name || d.districtId,
                'Division': dist?.divisionId?.replace('div-', '').toUpperCase() || '',
                'Category': d.category,
                'Location (Upazila / Area)': d.upazila || '',
                'Est. Cost BDT': d.estimatedCostBdt,
                'Entry Fee BDT': d.entryFeeBdt || 0,
                'Best Time': d.bestTime,
                'Notes': d.notes || '',
                'Opening Hours': d.openingHours || '',
                'Transport Info': d.transportInfo || '',
                'Nearby Hotels': d.nearbyHotels || '',
                'Popular Spot': d.isPopular ? 'Yes' : 'No',
                'Hidden Gem': d.isHiddenGem ? 'Yes' : 'No',
            };
        });
        const ws = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, 'Destinations');
        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Destinations.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buf);
    });
    app.get('/api/export/districts.xlsx', (_req, res) => {
        const wb = XLSX.utils.book_new();
        const rows = db.districts.map((d) => ({
            'ID': d.id,
            'District Name': d.name,
            'Bengali Name': d.nameBn || '',
            'Division': d.divisionId.replace('div-', '').toUpperCase(),
            'Latitude': d.lat,
            'Longitude': d.lng,
            'Main Attraction': d.mainAttraction || '',
            'Best Time': d.bestTime || '',
            'How to Reach': d.howToReach || '',
            'Transport Cost': d.transportCost || '',
            'Accommodation': d.accommodation || '',
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, '64 Districts');
        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_64_Districts.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buf);
    });
    app.get('/api/export/trains.xlsx', (_req, res) => {
        const wb = XLSX.utils.book_new();
        const rows = db.trains.map((t) => ({
            'Train Number': t.trainNumber,
            'Train Name': t.name,
            'Bengali Name': t.nameBn || '',
            'From Station': t.fromStation,
            'To Station': t.toStation,
            'Departure Time': t.departureTime,
            'Arrival Time': t.arrivalTime,
            'Duration (Mins)': t.durationMins,
            'Weekly Off': t.weeklyOff,
            'Seat Classes': t.seatClasses,
            'Fare (BDT)': t.fareBdt,
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, 'Bangladesh Railway Trains');
        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Trains.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buf);
    });
    app.get('/api/export/foods.xlsx', (_req, res) => {
        const wb = XLSX.utils.book_new();
        const rows = db.foods.map((f) => {
            const dist = db.districts.find((x) => x.id === f.districtId);
            return {
                'ID': f.id,
                'Food Name': f.name,
                'Bengali Name': f.nameBn || '',
                'District': dist?.name || f.districtId,
                'Type': f.type,
                'Description': f.description,
            };
        });
        const ws = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, 'Famous Foods');
        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Foods.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buf);
    });
    app.get('/api/export/catalog.xlsx', (_req, res) => {
        const wb = XLSX.utils.book_new();
        // Sheet 1: Destinations
        const dRows = db.destinations.filter(d => d.published).map((d) => {
            const dist = db.districts.find((x) => x.id === d.districtId);
            return {
                'ID': d.id,
                'Name': d.name,
                'Bengali Name': d.nameBn || '',
                'District': dist?.name || d.districtId,
                'Category': d.category,
                'Est. Cost BDT': d.estimatedCostBdt,
                'Best Time': d.bestTime,
            };
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dRows), 'Destinations');
        // Sheet 2: Districts
        const distRows = db.districts.map((d) => ({
            'ID': d.id,
            'District Name': d.name,
            'Bengali Name': d.nameBn || '',
            'Division': d.divisionId.replace('div-', '').toUpperCase(),
            'Main Attraction': d.mainAttraction || '',
            'Best Time': d.bestTime || '',
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(distRows), '64 Districts');
        // Sheet 3: Foods
        const fRows = db.foods.map((f) => ({
            'ID': f.id,
            'Name': f.name,
            'Bengali Name': f.nameBn || '',
            'District ID': f.districtId,
            'Type': f.type,
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fRows), 'Foods & Products');
        // Sheet 4: Trains
        const tRows = db.trains.map((t) => ({
            'Train #': t.trainNumber,
            'Train Name': t.name,
            'Route': `${t.fromStation} -> ${t.toStation}`,
            'Dep': t.departureTime,
            'Arr': t.arrivalTime,
            'Fare (BDT)': t.fareBdt,
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tRows), 'Trains');
        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Complete_Catalog.xlsx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buf);
    });
}
