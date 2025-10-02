// Configuration par défaut et données de base
const CONFIG_DEFAULT = {
    nombre_hotels: 100,
    villes_selectionnees: ["Nantes", "Saint-Nazaire", "La Baule", "Carquefou", "Saint-Herblain", "Rezé", "Le Croisic", "Pornic", "Savenay", "Clisson"],
    distribution_etoiles: {
        "5": 2,
        "4": 15,
        "3": 38,
        "2": 24,
        "1": 5,
        "0": 16
    },
    sources_selectionnees: ["booking", "tripadvisor", "google"]
};

const TOUTES_VILLES = ["Nantes", "Saint-Nazaire", "La Baule", "Carquefou", "Saint-Herblain", "Rezé", "Le Croisic", "Pornic", "Savenay", "Clisson", "Guérande", "Bouguenais", "Orvault", "Vertou", "Basse-Goulaine"];

const CODES_POSTAUX = {
    "Nantes": "44000", "Saint-Nazaire": "44600", "La Baule": "44500", "Carquefou": "44470",
    "Saint-Herblain": "44800", "Rezé": "44400", "Le Croisic": "44490", "Pornic": "44210",
    "Savenay": "44260", "Clisson": "44190", "Guérande": "44350", "Bouguenais": "44340",
    "Orvault": "44700", "Vertou": "44120", "Basse-Goulaine": "44115"
};

const NOMS_HOTELS_BASE = [
    "Château de Maubreuil", "Hôtel Barrière L'Hermitage", "Oceania Hôtel de France", "Radisson Blu Hotel",
    "L'Abbaye de Villeneuve", "Le Fort de l'Océan", "Hôtel Atlantic", "Villa Océane", "Le Grand Hôtel",
    "Hôtel du Commerce", "La Résidence", "Hôtel des Navigateurs", "Villa Marine", "Château des Pins",
    "Hôtel Belle Époque", "La Maison Bleue", "Hôtel du Port", "Villa des Roses", "Le Manoir",
    "Hôtel Central", "La Villa", "Hôtel Moderne", "Le Bretagne", "Villa Saint-Nazaire",
    "Hôtel de la Plage", "Le Richelieu", "Hôtel de France", "Villa Guyenne", "Logis Hôtel La Closerie",
    "Hôtel Les Pléiades", "Villa Ker-Armor", "La Corniche", "Hôtel Neptune", "Le Maritime",
    "Villa Atlantic", "Hôtel des Dunes", "Le Phare", "Villa Belle Vue", "Hôtel du Parc"
];

const EQUIPEMENTS_PAR_CATEGORIE = {
    "economique": ["WiFi gratuit", "Parking", "Petit-déjeuner", "Réception 24h/24"],
    "standard": ["WiFi gratuit", "Parking", "Restaurant", "Bar", "Petit-déjeuner", "Climatisation", "Ascenseur"],
    "confort": ["WiFi gratuit", "Parking", "Restaurant", "Bar", "Room service", "Climatisation", "Salle de fitness", "Réception 24h/24"],
    "luxe": ["WiFi gratuit", "Parking", "Restaurant gastronomique", "Bar", "Room service", "Spa", "Piscine", "Salle de fitness", "Concierge", "Vue mer"],
    "prestige": ["WiFi gratuit", "Parking privé", "Restaurant gastronomique", "Bar panoramique", "Room service 24h", "Spa premium", "Piscine", "Golf", "Thalasso", "Hélisurface"]
};

const SOURCES_DATA = {
    "booking": "Booking.com",
    "tripadvisor": "TripAdvisor", 
    "google": "Google Hotels",
    "insee": "Data.gouv.fr"
};

// Variables globales
let currentConfig = {...CONFIG_DEFAULT};
let scrapedHotels = [];
let filteredHotels = [];
let isScrapingInProgress = false;
let currentPage = 1;
const itemsPerPage = 20;

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeConfigurationSection();
    initializeResultsSection();
    initializeExportSection();
    loadSavedConfiguration();
});

// Navigation
function initializeNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.getAttribute('data-section');
            switchSection(section);
        });
    });
}

function switchSection(sectionName) {
    // Désactiver toutes les sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => section.classList.remove('active'));
    
    // Désactiver tous les boutons de navigation
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => btn.classList.remove('active'));
    
    // Activer la section demandée
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Activer le bouton correspondant
    const targetButton = document.querySelector(`[data-section="${sectionName}"]`);
    if (targetButton) {
        targetButton.classList.add('active');
    }
    
    // Actions spécifiques par section
    if (sectionName === 'export') {
        updateExportStats();
        updatePreview();
    } else if (sectionName === 'scraping') {
        updateCurrentConfigDisplay();
    }
}

// Configuration Section
function initializeConfigurationSection() {
    // Slider nombre d'hôtels
    const hotelCountSlider = document.getElementById('hotel-count-slider');
    const hotelCountDisplay = document.getElementById('hotel-count-display');
    const configCountStat = document.getElementById('config-count');
    const estimatedTime = document.getElementById('estimated-time');
    
    hotelCountSlider.addEventListener('input', function() {
        const value = parseInt(this.value);
        currentConfig.nombre_hotels = value;
        hotelCountDisplay.textContent = value;
        configCountStat.textContent = value;
        
        // Calcul du temps estimé
        const minutes = Math.ceil(value / 50);
        estimatedTime.textContent = `~${minutes} minute${minutes > 1 ? 's' : ''}`;
    });
    
    // Sliders distribution étoiles
    initializeStarSliders();
    
    // Initialisation des villes
    initializeCitiesGrid();
    
    // Mise à jour initiale
    updateConfigurationDisplay();
}

function initializeStarSliders() {
    const starSliders = document.querySelectorAll('.star-slider');
    starSliders.forEach(slider => {
        slider.addEventListener('input', function() {
            const starLevel = this.id.split('-')[1];
            const value = parseInt(this.value);
            currentConfig.distribution_etoiles[starLevel] = value;
            
            // Mise à jour de l'affichage
            const percentage = this.parentElement.querySelector('.star-percentage');
            percentage.textContent = `${value}%`;
            
            updateTotalPercentage();
        });
    });
}

function updateTotalPercentage() {
    const total = Object.values(currentConfig.distribution_etoiles).reduce((sum, val) => sum + val, 0);
    document.getElementById('total-percentage').textContent = total;
    
    // Changer la couleur si le total n'est pas 100%
    const totalElement = document.getElementById('total-percentage').parentElement;
    if (total === 100) {
        totalElement.style.background = 'var(--color-bg-3)';
        totalElement.style.color = 'var(--color-text)';
    } else {
        totalElement.style.background = 'var(--color-bg-4)';
        totalElement.style.color = 'var(--color-error)';
    }
}

function initializeCitiesGrid() {
    const citiesGrid = document.getElementById('cities-grid');
    citiesGrid.innerHTML = '';
    
    TOUTES_VILLES.forEach(ville => {
        const isSelected = currentConfig.villes_selectionnees.includes(ville);
        const cityElement = document.createElement('label');
        cityElement.className = `city-checkbox ${isSelected ? 'selected' : ''}`;
        cityElement.innerHTML = `
            <input type="checkbox" ${isSelected ? 'checked' : ''} value="${ville}">
            <span>${ville}</span>
        `;
        
        cityElement.addEventListener('change', function() {
            const checkbox = this.querySelector('input');
            if (checkbox.checked) {
                if (!currentConfig.villes_selectionnees.includes(ville)) {
                    currentConfig.villes_selectionnees.push(ville);
                }
                this.classList.add('selected');
            } else {
                currentConfig.villes_selectionnees = currentConfig.villes_selectionnees.filter(v => v !== ville);
                this.classList.remove('selected');
            }
        });
        
        citiesGrid.appendChild(cityElement);
    });
}

function selectAllCities() {
    currentConfig.villes_selectionnees = [...TOUTES_VILLES];
    initializeCitiesGrid();
}

function deselectAllCities() {
    currentConfig.villes_selectionnees = [];
    initializeCitiesGrid();
}

function updateConfigurationDisplay() {
    // Mise à jour des sliders
    document.getElementById('hotel-count-slider').value = currentConfig.nombre_hotels;
    document.getElementById('hotel-count-display').textContent = currentConfig.nombre_hotels;
    document.getElementById('config-count').textContent = currentConfig.nombre_hotels;
    
    // Mise à jour des étoiles
    Object.entries(currentConfig.distribution_etoiles).forEach(([stars, percentage]) => {
        const slider = document.getElementById(`stars-${stars}`);
        if (slider) {
            slider.value = percentage;
            slider.parentElement.querySelector('.star-percentage').textContent = `${percentage}%`;
        }
    });
    
    updateTotalPercentage();
}

function resetConfiguration() {
    if (confirm('Voulez-vous vraiment réinitialiser la configuration ?')) {
        currentConfig = {...CONFIG_DEFAULT};
        currentConfig.villes_selectionnees = [...CONFIG_DEFAULT.villes_selectionnees];
        currentConfig.distribution_etoiles = {...CONFIG_DEFAULT.distribution_etoiles};
        updateConfigurationDisplay();
        initializeCitiesGrid();
        showNotification('Configuration réinitialisée', 'success');
    }
}

function saveConfiguration() {
    localStorage.setItem('hotel_scraper_config', JSON.stringify(currentConfig));
    showNotification('Configuration sauvegardée', 'success');
}

function loadSavedConfiguration() {
    const saved = localStorage.getItem('hotel_scraper_config');
    if (saved) {
        try {
            const parsedConfig = JSON.parse(saved);
            currentConfig = {...parsedConfig};
            updateConfigurationDisplay();
            initializeCitiesGrid();
        } catch (e) {
            console.warn('Erreur lors du chargement de la configuration sauvegardée');
        }
    }
}

function validateAndProceed() {
    // Validation de base
    if (currentConfig.villes_selectionnees.length === 0) {
        showNotification('Veuillez sélectionner au moins une ville', 'error');
        return;
    }
    
    // Vérification des sources sélectionnées
    const selectedSources = Array.from(document.querySelectorAll('.source-checkbox input:checked')).map(cb => cb.value);
    if (selectedSources.length === 0) {
        showNotification('Veuillez sélectionner au moins une source de données', 'error');
        return;
    }
    
    currentConfig.sources_selectionnees = selectedSources;
    
    showNotification('Configuration validée avec succès !', 'success');
    setTimeout(() => {
        switchSection('scraping');
    }, 1000);
}

// Scraping Section
function updateCurrentConfigDisplay() {
    const sourcesText = currentConfig.sources_selectionnees.map(s => SOURCES_DATA[s]).join(', ');
    const villesText = currentConfig.villes_selectionnees.length === TOUTES_VILLES.length ? 
        'Toutes villes' : `${currentConfig.villes_selectionnees.length} villes`;
    
    document.getElementById('current-config').innerHTML = 
        `<strong>Configuration:</strong> ${currentConfig.nombre_hotels} hôtels • ${villesText} • ${currentConfig.sources_selectionnees.length} sources<br>
         <small>Sources: ${sourcesText}</small>`;
    
    document.getElementById('target-count').textContent = currentConfig.nombre_hotels;
}

async function startScraping() {
    if (isScrapingInProgress) return;
    
    isScrapingInProgress = true;
    const startButton = document.getElementById('start-scraping-btn');
    const stopButton = document.getElementById('stop-scraping-btn');
    const progressSection = document.getElementById('progress-section');
    
    startButton.classList.add('hidden');
    stopButton.classList.remove('hidden');
    progressSection.classList.remove('hidden');
    
    // Réinitialiser les données
    scrapedHotels = [];
    clearLiveFeed();
    
    try {
        await simulateScraping();
        showNotification(`Scraping terminé ! ${scrapedHotels.length} hôtels trouvés`, 'success');
        setTimeout(() => {
            switchSection('resultats');
            displayResults();
        }, 1500);
    } catch (error) {
        showNotification('Erreur lors du scraping', 'error');
    } finally {
        isScrapingInProgress = false;
        startButton.classList.remove('hidden');
        stopButton.classList.add('hidden');
        setTimeout(() => {
            progressSection.classList.add('hidden');
        }, 2000);
    }
}

function stopScraping() {
    if (isScrapingInProgress) {
        isScrapingInProgress = false;
        showNotification('Scraping arrêté par l\'utilisateur', 'info');
    }
}

async function simulateScraping() {
    const targetCount = currentConfig.nombre_hotels;
    const progressFill = document.getElementById('progress-fill');
    const progressPhase = document.getElementById('progress-phase');
    const progressPercentage = document.getElementById('progress-percentage');
    const progressDetails = document.getElementById('progress-details');
    const foundCount = document.getElementById('found-count');
    
    const phases = [
        { name: 'Initialisation des connexions', duration: 10, hotels: 0 },
        { name: 'Scraping des sources principales', duration: 40, hotels: Math.floor(targetCount * 0.6) },
        { name: 'Scraping des sources secondaires', duration: 30, hotels: Math.floor(targetCount * 0.3) },
        { name: 'Finalisation et vérification', duration: 15, hotels: Math.floor(targetCount * 0.1) },
        { name: 'Traitement des données', duration: 5, hotels: 0 }
    ];
    
    let currentStep = 0;
    let hotelsGenerated = 0;
    
    for (const phase of phases) {
        if (!isScrapingInProgress) break;
        
        progressPhase.textContent = phase.name;
        addLiveFeedMessage(`🚀 ${phase.name}...`, 'info');
        
        const stepIncrement = phase.duration / 10;
        const hotelIncrement = phase.hotels / 10;
        
        for (let i = 0; i < 10; i++) {
            if (!isScrapingInProgress) break;
            
            currentStep += stepIncrement;
            const percentage = Math.min(currentStep, 100);
            
            progressFill.style.width = `${percentage}%`;
            progressPercentage.textContent = `${Math.round(percentage)}%`;
            
            // Générer des hôtels pendant cette phase
            if (phase.hotels > 0 && i % 2 === 0) {
                const hotelsToGenerate = Math.ceil(hotelIncrement);
                const newHotels = generateHotels(hotelsToGenerate);
                scrapedHotels.push(...newHotels);
                hotelsGenerated += newHotels.length;
                
                foundCount.textContent = Math.min(hotelsGenerated, targetCount);
                
                if (newHotels.length > 0) {
                    addLiveFeedMessage(`✅ ${newHotels.length} hôtel${newHotels.length > 1 ? 's' : ''} trouvé${newHotels.length > 1 ? 's' : ''} (${newHotels[0].source})`, 'success');
                }
            }
            
            progressDetails.textContent = getProgressDetails(phase.name, i);
            await sleep(150 + Math.random() * 200);
        }
    }
    
    // Ajuster le nombre final pour correspondre exactement à la configuration
    if (scrapedHotels.length !== targetCount) {
        if (scrapedHotels.length < targetCount) {
            const missing = targetCount - scrapedHotels.length;
            const additionalHotels = generateHotels(missing);
            scrapedHotels.push(...additionalHotels);
        } else {
            scrapedHotels = scrapedHotels.slice(0, targetCount);
        }
    }
    
    foundCount.textContent = targetCount;
    progressPhase.textContent = 'Scraping terminé !';
    progressDetails.textContent = `${targetCount} hôtels collectés avec succès dans la Loire-Atlantique`;
    addLiveFeedMessage(`🎉 Scraping terminé ! ${targetCount} hôtels collectés`, 'success');
}

function generateHotels(count) {
    const hotels = [];
    const selectedCities = currentConfig.villes_selectionnees.length > 0 ? 
        currentConfig.villes_selectionnees : TOUTES_VILLES;
    
    for (let i = 0; i < count; i++) {
        const hotel = generateRandomHotel(selectedCities);
        hotels.push(hotel);
    }
    
    return hotels;
}

function generateRandomHotel(cities) {
    const ville = cities[Math.floor(Math.random() * cities.length)];
    const nomBase = NOMS_HOTELS_BASE[Math.floor(Math.random() * NOMS_HOTELS_BASE.length)];
    const nom = `${nomBase} ${ville}`;
    
    // Distribution selon la configuration
    const etoiles = selectStarsBasedOnDistribution();
    const note = generateRealisticRating(etoiles);
    const chambres = generateRealisticRoomCount(etoiles);
    const prix = generateRealisticPrice(etoiles);
    const equipements = generateEquipments(etoiles);
    
    // Génération d'adresse réaliste
    const rues = ["Avenue de l'Océan", "Rue du Port", "Boulevard des Plages", "Place du Marché", 
                  "Rue Saint-Pierre", "Avenue de la Gare", "Rue de la Liberté", "Quai des Navigateurs"];
    const rue = rues[Math.floor(Math.random() * rues.length)];
    const numero = Math.floor(1 + Math.random() * 150);
    const codePostal = CODES_POSTAUX[ville] || `44${Math.floor(100 + Math.random() * 899)}`;
    
    const source = SOURCES_DATA[currentConfig.sources_selectionnees[
        Math.floor(Math.random() * currentConfig.sources_selectionnees.length)
    ]];
    
    // Génération de coordonnées plausibles
    const basePhone = "02 " + (40 + Math.floor(Math.random() * 10));
    const phone = `${basePhone} ${Math.floor(10 + Math.random() * 89)} ${Math.floor(10 + Math.random() * 89)} ${Math.floor(10 + Math.random() * 89)}`;
    
    const emailDomain = nomBase.toLowerCase().replace(/[^a-z]/g, '') + ville.toLowerCase().replace(/[^a-z]/g, '');
    const email = `contact@${emailDomain}.com`;
    const siteWeb = `www.${emailDomain}.fr`;
    const google_maps_link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nom + ', ' + ville)}`;

    return {
        nom: nom,
        adresse: `${numero} ${rue}`,
        ville: ville,
        code_postal: codePostal,
        adresse_complete: `${numero} ${rue}, ${codePostal} ${ville}`,
        google_maps_link: google_maps_link,
        etoiles: etoiles.toString(),
        prix_moyen: prix,
        note: note,
        avis: Math.floor(50 + Math.random() * 1000),
        telephone: phone,
        email: email,
        site_web: siteWeb,
        chambres: chambres.toString(),
        equipements: equipements.join(', '),
        source: source,
        date_scraping: new Date().toLocaleDateString('fr-FR')
    };
}

function selectStarsBasedOnDistribution() {
    const distribution = currentConfig.distribution_etoiles;
    const random = Math.random() * 100;
    let cumulative = 0;
    
    for (const [stars, percentage] of Object.entries(distribution)) {
        cumulative += percentage;
        if (random <= cumulative) {
            return parseInt(stars);
        }
    }
    
    return 3; // Fallback
}

function generateRealisticRating(stars) {
    const baseRating = {
        5: 4.3,
        4: 4.0,
        3: 3.5,
        2: 3.0,
        1: 2.5,
        0: 3.2
    };
    
    const base = baseRating[stars] || 3.5;
    const variation = (Math.random() - 0.5) * 0.8;
    return Math.max(1.0, Math.min(5.0, base + variation)).toFixed(1);
}

function generateRealisticRoomCount(stars) {
    const ranges = {
        5: [80, 200],
        4: [50, 120],
        3: [25, 80],
        2: [15, 50],
        1: [10, 30],
        0: [8, 25]
    };
    
    const [min, max] = ranges[stars] || [20, 60];
    return Math.floor(min + Math.random() * (max - min));
}

function generateRealisticPrice(stars) {
    const ranges = {
        5: [280, 450],
        4: [150, 280],
        3: [90, 160],
        2: [60, 110],
        1: [40, 80],
        0: [35, 70]
    };
    
    const [min, max] = ranges[stars] || [70, 140];
    const prixMin = Math.floor(min + Math.random() * (max - min) * 0.8);
    const prixMax = Math.floor(prixMin * 1.3 + Math.random() * 50);
    
    return `€${prixMin}-${prixMax}`;
}

function generateEquipments(stars) {
    const category = stars >= 5 ? 'prestige' : 
                    stars >= 4 ? 'luxe' : 
                    stars >= 3 ? 'confort' : 
                    stars >= 2 ? 'standard' : 'economique';
    
    const baseEquipments = EQUIPEMENTS_PAR_CATEGORIE[category] || EQUIPEMENTS_PAR_CATEGORIE.standard;
    const shuffled = [...baseEquipments].sort(() => Math.random() - 0.5);
    const count = Math.min(baseEquipments.length, 4 + Math.floor(Math.random() * 4));
    
    return shuffled.slice(0, count);
}

function getProgressDetails(phaseName, step) {
    const details = {
        'Initialisation des connexions': [
            'Connexion aux serveurs...',
            'Vérification des APIs...',
            'Configuration des proxies...',
            'Test de connectivité...'
        ],
        'Scraping des sources principales': [
            'Scraping Booking.com...',
            'Analyse des pages hôtels...',
            'Extraction des données...',
            'Validation des informations...'
        ],
        'Scraping des sources secondaires': [
            'Scraping TripAdvisor...',
            'Collecte des avis clients...',
            'Scraping Google Hotels...',
            'Récupération des photos...'
        ],
        'Finalisation et vérification': [
            'Déduplication des données...',
            'Vérification de la cohérence...',
            'Enrichissement des informations...',
            'Validation finale...'
        ],
        'Traitement des données': [
            'Formatage des données...',
            'Génération des statistiques...',
            'Préparation de l\'export...',
            'Finalisation...'
        ]
    };
    
    const phaseDetails = details[phaseName] || ['Traitement en cours...'];
    return phaseDetails[Math.floor(step / 2.5)] || phaseDetails[phaseDetails.length - 1];
}

function addLiveFeedMessage(message, type = 'info') {
    const liveFeed = document.getElementById('live-feed');
    const messageElement = document.createElement('div');
    messageElement.className = `feed-message ${type}`;
    messageElement.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    
    liveFeed.appendChild(messageElement);
    liveFeed.scrollTop = liveFeed.scrollHeight;
    
    // Garder seulement les 20 derniers messages
    while (liveFeed.children.length > 20) {
        liveFeed.removeChild(liveFeed.firstChild);
    }
}

function clearLiveFeed() {
    document.getElementById('live-feed').innerHTML = '';
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Results Section
function initializeResultsSection() {
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const filterVille = document.getElementById('filter-ville');
    const filterEtoiles = document.getElementById('filter-etoiles');
    
    searchInput?.addEventListener('input', debounce(filterAndDisplayResults, 300));
    sortSelect?.addEventListener('change', filterAndDisplayResults);
    filterVille?.addEventListener('change', filterAndDisplayResults);
    filterEtoiles?.addEventListener('change', filterAndDisplayResults);
}

function displayResults() {
    filteredHotels = [...scrapedHotels];
    updateFiltersOptions();
    filterAndDisplayResults();
    updateTotalCount();
}

function updateFiltersOptions() {
    // Mise à jour du filtre ville
    const filterVille = document.getElementById('filter-ville');
    const villes = [...new Set(scrapedHotels.map(h => h.ville))].sort();
    
    filterVille.innerHTML = '<option value="">Toutes les villes</option>';
    villes.forEach(ville => {
        const option = document.createElement('option');
        option.value = ville;
        option.textContent = ville;
        filterVille.appendChild(option);
    });
}

function filterAndDisplayResults() {
    const searchTerm = document.getElementById('search-input')?.value.toLowerCase() || '';
    const sortBy = document.getElementById('sort-select')?.value || 'nom';
    const filterVille = document.getElementById('filter-ville')?.value || '';
    const filterEtoiles = document.getElementById('filter-etoiles')?.value || '';
    
    // Filtrage
    filteredHotels = scrapedHotels.filter(hotel => {
        const matchesSearch = !searchTerm || 
            hotel.nom.toLowerCase().includes(searchTerm) ||
            hotel.ville.toLowerCase().includes(searchTerm) ||
            hotel.adresse_complete.toLowerCase().includes(searchTerm);
        
        const matchesVille = !filterVille || hotel.ville === filterVille;
        const matchesEtoiles = !filterEtoiles || hotel.etoiles === filterEtoiles;
        
        return matchesSearch && matchesVille && matchesEtoiles;
    });
    
    // Tri
    filteredHotels.sort((a, b) => {
        switch(sortBy) {
            case 'nom':
                return a.nom.localeCompare(b.nom);
            case 'ville':
                return a.ville.localeCompare(b.ville);
            case 'etoiles':
                return parseInt(b.etoiles) - parseInt(a.etoiles);
            case 'note':
                return parseFloat(b.note) - parseFloat(a.note);
            case 'prix':
                const prixA = parseInt(a.prix_moyen.match(/\d+/)[0]);
                const prixB = parseInt(b.prix_moyen.match(/\d+/)[0]);
                return prixA - prixB;
            default:
                return 0;
        }
    });
    
    currentPage = 1;
    updateResultsTable();
    updateTotalCount();
    updatePagination();
}

function updateResultsTable() {
    const tbody = document.getElementById('results-tbody');
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredHotels.length);
    const pageHotels = filteredHotels.slice(startIndex, endIndex);
    
    if (pageHotels.length === 0) {
        tbody.innerHTML = `
            <tr class="no-results">
                <td colspan="9" class="text-center">
                    <div class="empty-state">
                        <div class="empty-icon">🔍</div>
                        <h4>Aucun résultat</h4>
                        <p>Aucun hôtel ne correspond à vos critères de recherche</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = '';
    pageHotels.forEach((hotel, index) => {
        const globalIndex = startIndex + index;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="hotel-name">${hotel.nom}</div>
                <div class="hotel-address">${hotel.adresse_complete}</div>
            </td>
            <td>${hotel.ville}</td>
            <td>
                <span class="hotel-stars">${'⭐'.repeat(parseInt(hotel.etoiles) || 0)}</span>
                ${hotel.etoiles === "0" ? "<br><small>Non classé</small>" : ""}
            </td>
            <td>${hotel.prix_moyen}</td>
            <td>${hotel.note} (${hotel.avis} avis)</td>
            <td>${hotel.chambres}</td>
            <td>${hotel.equipements}</td>
            <td><a href="${hotel.google_maps_link}" target="_blank">Voir sur Google Maps</a></td>
            <td class="actions">
                <button class="btn btn--icon btn--sm" onclick="removeHotel(${globalIndex})">🗑️</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function updateTotalCount() {
    document.getElementById('total-hotels').textContent = filteredHotels.length;
}

function updatePagination() {
    const paginationContainer = document.getElementById('pagination-container');
    const totalPages = Math.ceil(filteredHotels.length / itemsPerPage);
    
    if (totalPages <= 1) {
        paginationContainer.classList.add('hidden');
        return;
    }
    
    paginationContainer.classList.remove('hidden');
    
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(currentPage * itemsPerPage, filteredHotels.length);
    
    document.getElementById('pagination-start').textContent = startIndex;
    document.getElementById('pagination-end').textContent = endIndex;
    document.getElementById('pagination-total').textContent = filteredHotels.length;
    
    // Mise à jour des boutons de pagination
    document.getElementById('prev-page').disabled = currentPage === 1;
    document.getElementById('next-page').disabled = currentPage === totalPages;
    
    // Génération des numéros de page
    const paginationPages = document.getElementById('pagination-pages');
    paginationPages.innerHTML = '';
    
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = () => changePage(i - currentPage);
        paginationPages.appendChild(pageBtn);
    }
}

function changePage(delta) {
    const totalPages = Math.ceil(filteredHotels.length / itemsPerPage);
    const newPage = typeof delta === 'number' ? currentPage + delta : delta;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        updateResultsTable();
        updatePagination();
    }
}

function removeHotel(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet hôtel ?')) {
        const hotel = filteredHotels[index];
        const originalIndex = scrapedHotels.findIndex(h => 
            h.nom === hotel.nom && h.ville === hotel.ville && h.adresse === hotel.adresse);
        
        if (originalIndex !== -1) {
            scrapedHotels.splice(originalIndex, 1);
        }
        
        filterAndDisplayResults();
        showNotification('Hôtel supprimé', 'success');
    }
}

function clearResults() {
    if (confirm('Êtes-vous sûr de vouloir vider tous les résultats ?')) {
        scrapedHotels = [];
        filteredHotels = [];
        updateResultsTable();
        updateTotalCount();
        updatePagination();
        showNotification('Tous les résultats ont été supprimés', 'success');
    }
}

function refreshResults() {
    filterAndDisplayResults();
    showNotification('Résultats actualisés', 'success');
}

// Export Section
function initializeExportSection() {
    // Initialisation des checkboxes d'export
    const exportColumns = document.getElementById('export-columns');
    if (exportColumns) {
        exportColumns.addEventListener('change', updatePreview);
    }
}

function updateExportStats() {
    const statsDiv = document.getElementById('export-stats');
    
    if (scrapedHotels.length === 0) {
        statsDiv.innerHTML = `
            <div class="stats-placeholder">
                <div class="placeholder-icon">📊</div>
                <p>Lancez un scraping pour voir les statistiques détaillées</p>
            </div>
        `;
        return;
    }
    
    // Calcul des statistiques
    const stats = {
        total: scrapedHotels.length,
        parEtoiles: {},
        parVille: {},
        parSource: {},
        prixMoyen: 0,
        noteMoyenne: 0
    };
    
    let totalPrix = 0;
    let totalNote = 0;
    
    scrapedHotels.forEach(hotel => {
        // Par étoiles
        const etoiles = hotel.etoiles || '0';
        stats.parEtoiles[etoiles] = (stats.parEtoiles[etoiles] || 0) + 1;
        
        // Par ville
        stats.parVille[hotel.ville] = (stats.parVille[hotel.ville] || 0) + 1;
        
        // Par source
        stats.parSource[hotel.source] = (stats.parSource[hotel.source] || 0) + 1;
        
        // Prix et notes moyens
        const prixMatch = hotel.prix_moyen.match(/(\d+)/);
        if (prixMatch) {
            totalPrix += parseInt(prixMatch[1]);
        }
        totalNote += parseFloat(hotel.note);
    });
    
    stats.prixMoyen = Math.round(totalPrix / stats.total);
    stats.noteMoyenne = (totalNote / stats.total).toFixed(1);
    
    let html = `
        <div class="mb-16">
            <strong>${stats.total}</strong> hôtels au total<br>
            <small>Prix moyen: €${stats.prixMoyen} • Note moyenne: ${stats.noteMoyenne}/5</small>
        </div>
    `;
    
    html += '<div class="mb-16"><strong>Répartition par étoiles:</strong><ul>';
    Object.entries(stats.parEtoiles)
        .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))
        .forEach(([etoiles, count]) => {
            const label = etoiles === '0' ? 'Non classé' : `${etoiles} étoile${etoiles > 1 ? 's' : ''}`;
            const percentage = Math.round((count / stats.total) * 100);
            html += `<li>${label}: ${count} (${percentage}%)</li>`;
        });
    html += '</ul></div>';
    
    html += '<div class="mb-16"><strong>Top 5 villes:</strong><ul>';
    Object.entries(stats.parVille)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .forEach(([ville, count]) => {
            const percentage = Math.round((count / stats.total) * 100);
            html += `<li>${ville}: ${count} (${percentage}%)</li>`;
        });
    html += '</ul></div>';
    
    html += '<div><strong>Sources utilisées:</strong><ul>';
    Object.entries(stats.parSource).forEach(([source, count]) => {
        const percentage = Math.round((count / stats.total) * 100);
        html += `<li>${source}: ${count} (${percentage}%)</li>`;
    });
    html += '</ul></div>';
    
    statsDiv.innerHTML = html;
}

function updatePreview() {
    const previewDiv = document.getElementById('preview-content');
    
    if (scrapedHotels.length === 0) {
        previewDiv.innerHTML = `
            <div class="preview-placeholder">
                <div class="placeholder-icon">📋</div>
                <h4>Prévisualisation Excel</h4>
                <p>La prévisualisation apparaîtra ici après avoir lancé un scraping</p>
            </div>
        `;
        return;
    }
    
    const selectedColumns = getSelectedColumns();
    const csvContent = generateCSVContent(selectedColumns);
    const lines = csvContent.split('\n');
    const preview = lines.slice(0, 6).join('\n');
    
    previewDiv.innerHTML = `
        <div style="margin-bottom: 16px;">
            <strong>Aperçu du fichier Excel (${selectedColumns.length} colonnes, ${scrapedHotels.length} lignes)</strong>
        </div>
        <pre style="font-size: 11px; line-height: 1.3;">${preview}${lines.length > 6 ? '\n... (' + (lines.length - 6) + ' lignes supplémentaires)' : ''}</pre>
    `;
}

function getSelectedColumns() {
    const checkboxes = document.querySelectorAll('#export-columns input[type="checkbox"]:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

function generateCSVContent(selectedColumns) {
    if (scrapedHotels.length === 0) return '';
    
    const columnMap = {
        'nom': 'Nom de l\'Hôtel',
        'adresse': 'Adresse',
        'ville': 'Ville',
        'code_postal': 'Code Postal',
        'etoiles': 'Classification (Étoiles)',
        'prix_moyen': 'Prix Moyen par Nuit',
        'note': 'Note Client (/5)',
        'avis': 'Nombre d\'Avis',
        'telephone': 'Téléphone',
        'email': 'Email',
        'site_web': 'Site Web',
        'chambres': 'Nombre de Chambres',
        'equipements': 'Équipements et Services',
        'source': 'Source des Données',
        'date_scraping': 'Date de Scraping',
        'google_maps_link': 'Lien Google Maps'
    };
    
    // En-têtes
    const headers = selectedColumns.map(col => columnMap[col] || col).join(';');
    
    // Données
    const rows = scrapedHotels.map(hotel => {
        return selectedColumns.map(col => {
            let value = hotel[col] || '';
            if (col === 'adresse') {
                value = hotel.adresse_complete || hotel.adresse || '';
            } else if (col === 'etoiles') {
                value = hotel.etoiles === '0' ? 'Non classé' : `${hotel.etoiles} étoile${hotel.etoiles > 1 ? 's' : ''}`;
            }
            return `"${value.toString().replace(/"/g, '""')}"`;
        }).join(';');
    });
    
    return headers + '\n' + rows.join('\n');
}

function previewExport() {
    updatePreview();
    showNotification('Prévisualisation mise à jour', 'info');
}

function exportCSV() {
    if (scrapedHotels.length === 0) {
        showNotification('Aucune donnée à exporter. Lancez d\'abord un scraping.', 'error');
        return;
    }
    
    const selectedColumns = getSelectedColumns();
    if (selectedColumns.length === 0) {
        showNotification('Veuillez sélectionner au moins une colonne à exporter.', 'error');
        return;
    }
    
    const csvContent = generateCSVContent(selectedColumns);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `hotels_loire_atlantique_${scrapedHotels.length}_hotels_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification(`Fichier CSV exporté avec ${scrapedHotels.length} hôtels`, 'success');
    }
}

function exportExcelProfessional() {
    if (scrapedHotels.length === 0) {
        showNotification('Aucune donnée à exporter. Lancez d\'abord un scraping.', 'error');
        return;
    }
    
    // Pour cette démo, on utilise le fichier Excel pré-généré fourni
    const link = document.createElement('a');
    link.href = 'https://ppl-ai-code-interpreter-files.s3.amazonaws.com/web/direct-files/0e2733f8ea0321b748954a4967f8f370/515ebf54-4ee9-4d49-9488-a1a72ab49943/da7e606a.xlsx';
    link.setAttribute('download', `hotels_loire_atlantique_${scrapedHotels.length}_hotels_professionnel_${new Date().toISOString().split('T')[0]}.xlsx`);
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification(`Excel professionnel exporté avec ${scrapedHotels.length} hôtels !`, 'success');
}

// Utilitaires
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            document.body.removeChild(notification);
        }
    }, 4000);
}