#!/usr/bin/env python3
"""
duke_maps_client.py — DukeMaps GraphQL GIS scraper and catalog generator.

Automates fetching official Duke University campus building footprints and
spatial geometries via the Duke OIT Maps GraphQL API (maps.duke.edu).

Merges official GIS building polygons with high-resolution food stall micro-coordinates,
verified halal notes, operating metadata, and Duke Mobile Order assets.

Exports:
  - dukeislam/data/campus-buildings.json
  - dukeislam/data/campus-dining-venues.json
  - outputs/campus_buildings.geojson
"""

import argparse
import json
import os
import sys
import urllib.request
import urllib.error

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(REPO_ROOT, "dukeislam", "data")
OUTPUTS_DIR = os.path.join(REPO_ROOT, "outputs")

GRAPHQL_URL = "https://dm-graphql.api.oit.duke.edu/api"

# Official Duke Campus Buildings Configuration
BUILDINGS_CONFIG = [
    {
        "id": "35",
        "shortName": "Brodhead Center (West Union)",
        "isFocus": True,
        "campus": "West",
        "hasHalal": True,
        "fillColor": "#001A57",       # Signature Duke Navy
        "strokeColor": "#c82d30",     # Duke Red Accent border matching DukeMaps focus=35
        "fillOpacity": 1.0,           # Solid 1.0 to ensure clean vector presentation
        "strokeWidth": 2.5,
    },
    {
        "id": "96",
        "shortName": "Bryan Center",
        "isFocus": False,
        "campus": "West",
        "hasHalal": True,
        "fillColor": "#1D3557",
        "strokeColor": "#001A57",
        "fillOpacity": 1.0,
        "strokeWidth": 2.0,
    },
    {
        "id": "201",
        "shortName": "East Campus Union (Marketplace)",
        "isFocus": False,
        "campus": "East",
        "hasHalal": True,
        "fillColor": "#1D3557",
        "strokeColor": "#001A57",
        "fillOpacity": 1.0,
        "strokeWidth": 2.0,
    },
    {
        "id": "392",
        "shortName": "Perkins Library (The Perk)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": True,
        "fillColor": "#2B4C6F",
        "strokeColor": "#001A57",
        "fillOpacity": 1.0,
        "strokeWidth": 1.5,
    },
    {
        "id": "202",
        "shortName": "Sanford School (Sanford Deli)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": True,
        "fillColor": "#2B4C6F",
        "strokeColor": "#001A57",
        "fillOpacity": 1.0,
        "strokeWidth": 1.5,
    },
    {
        "id": "335",
        "shortName": "Divinity School (Zweli's Cafe)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": False,
        "fillColor": "#4A6FA5",
        "strokeColor": "#001A57",
        "fillOpacity": 0.45,
        "strokeWidth": 1.5,
    },
    {
        "id": "101",
        "shortName": "Hudson Hall Engineering (Twinnie's)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": False,
        "fillColor": "#4A6FA5",
        "strokeColor": "#001A57",
        "fillOpacity": 0.45,
        "strokeWidth": 1.5,
    },
    {
        "id": "330",
        "shortName": "Duke Law (Cafe at Duke Law)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": False,
        "fillColor": "#4A6FA5",
        "strokeColor": "#001A57",
        "fillOpacity": 0.45,
        "strokeWidth": 1.5,
    },
    {
        "id": "184",
        "shortName": "Keohane Quad (Bella Union & Pitchfork's)",
        "isFocus": False,
        "campus": "West",
        "hasHalal": False,
        "fillColor": "#4A6FA5",
        "strokeColor": "#001A57",
        "fillOpacity": 0.45,
        "strokeWidth": 1.5,
    },
    {
        "id": "129",
        "shortName": "Freeman Center for Jewish Life",
        "isFocus": False,
        "campus": "Central",
        "hasHalal": False,
        "fillColor": "#4A6FA5",
        "strokeColor": "#001A57",
        "fillOpacity": 0.45,
        "strokeWidth": 1.5,
    },
    # Surrounding Landmark Buildings for Contextual Duke Campus Feel
    {
        "id": "290",
        "shortName": "Duke Chapel",
        "isFocus": False,
        "campus": "West",
        "isLandmark": True,
        "fillColor": "#8C9BAE",
        "strokeColor": "#5C6B7E",
        "fillOpacity": 0.35,
        "strokeWidth": 1.2,
    },
    {
        "id": "36",
        "shortName": "Page Auditorium",
        "isFocus": False,
        "campus": "West",
        "isLandmark": True,
        "fillColor": "#8C9BAE",
        "strokeColor": "#5C6B7E",
        "fillOpacity": 0.35,
        "strokeWidth": 1.2,
    },
    {
        "id": "331",
        "shortName": "Penn Pavilion",
        "isFocus": False,
        "campus": "West",
        "isLandmark": True,
        "fillColor": "#8C9BAE",
        "strokeColor": "#5C6B7E",
        "fillOpacity": 0.35,
        "strokeWidth": 1.2,
    },
    {
        "id": "327",
        "shortName": "Few Quad",
        "isFocus": False,
        "campus": "West",
        "isLandmark": True,
        "fillColor": "#8C9BAE",
        "strokeColor": "#5C6B7E",
        "fillOpacity": 0.3,
        "strokeWidth": 1.0,
    },
    {
        "id": "325",
        "shortName": "Kilgo Quad",
        "isFocus": False,
        "campus": "West",
        "isLandmark": True,
        "fillColor": "#8C9BAE",
        "strokeColor": "#5C6B7E",
        "fillOpacity": 0.3,
        "strokeWidth": 1.0,
    },
]

# Dining Venues Catalog with Micro-Coordinates & Official Mobile Order Icons
DINING_VENUES = [
    {
        "id": "ginger-soy",
        "name": "Ginger + Soy",
        "menuName": "Ginger + Soy",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.000912, -78.939266],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Ginger Chicken and Grilled Teriyaki Chicken halal. The beef here isn’t halal.",
        "cuisine": "Pan-Asian, Noodles & Bowls",
        "mobileOrderId": 170,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1585676052860.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Ginger+%2B+Soy+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21594-PL"
    },
    {
        "id": "tandoor-indian-cuisine",
        "name": "Tandoor Indian Cuisine",
        "menuName": "Tandoor Indian Cuisine",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00108, -78.93958],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Chicken Tikka Masala, Chicken Biryani, Chicken 65, Beef Vindaloo and Lamb Curry halal.",
        "cuisine": "Authentic North & South Indian Curries",
        "mobileOrderId": 965,
        "iconUrl": "/images/mobile-order/icon_location_19_18_129_1610975190893.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Tandoor+Indian+Cuisine+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21634-PL"
    },
    {
        "id": "il-forno",
        "name": "Il Forno",
        "menuName": "Il Forno",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.000679, -78.939423],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the build-your-own pasta chicken and the Buffalo Chicken Pizza halal.",
        "cuisine": "Wood-Fired Pizza & Made-to-Order Pasta",
        "mobileOrderId": 1410,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1701730116543.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Il+Forno+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21604-PL"
    },
    {
        "id": "sazon",
        "name": "Sazon",
        "menuName": "Sazon",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00055, -78.93948],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Chipotle Chicken halal.",
        "cuisine": "Latin & Mexican Burrito Bowls",
        "mobileOrderId": 1409,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1701729943321.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Sazon+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21626-PL"
    },
    {
        "id": "the-skillet",
        "name": "The Skillet",
        "menuName": "The Skillet",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00072, -78.93985],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the chicken tenders, fried chicken and Chicken and Waffles halal.",
        "cuisine": "Southern Comfort Food & Fried Chicken",
        "mobileOrderId": 964,
        "iconUrl": "/images/mobile-order/icon_location_19_18_129_1610975062760.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=The+Skillet+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21631-PL"
    },
    {
        "id": "the-farmstead",
        "name": "The Farmstead",
        "menuName": "The Farmstead",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00075, -78.9392],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Herb Roasted Chicken and Honey Garlic Chicken halal.",
        "cuisine": "Farm-to-Fork Salads & Warm Grain Bowls",
        "mobileOrderId": 242,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924817707.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=The+Farmstead+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21591-PL"
    },
    {
        "id": "cafe-brodhead",
        "name": "Cafe",
        "menuName": "Cafe",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "East Plaza Entrance",
        "coordinates": [36.00045, -78.93935],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Chicken Parmesan Panini, Chicken Shawarma and Chicken Arugula Sandwich halal.",
        "cuisine": "Artisan Paninis, Espresso & Grab-and-Go",
        "mobileOrderId": 236,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924391116.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Duke+Cafe+Brodhead+Center",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21588-PL"
    },
    {
        "id": "jbs-roast-chops",
        "name": "J.B.'s Roast & Chops",
        "menuName": "J.B.'s Roast & Chops",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00098, -78.93945],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the flame-roasted chicken and the grilled chicken halal.",
        "cuisine": "Rotisserie & Carvery",
        "mobileOrderId": 237,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924426731.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=JBs+Roast+and+Chops+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21607-PL"
    },
    {
        "id": "the-chefs-kitchen",
        "name": "The Chef's Kitchen",
        "menuName": "The Chef's Kitchen",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00085, -78.9395],
        "isHalalCertified": False,
        "halalNotes": "Rotating culinary station and pop-up teaching kitchen.",
        "cuisine": "Rotating Pop-Up Kitchen",
        "mobileOrderId": 1494,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1735832782689.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Chefs+Kitchen+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21590-PL"
    },
    {
        "id": "gyotaku",
        "name": "Gyotaku",
        "menuName": "Gyotaku",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.00072, -78.93941],
        "isHalalCertified": False,
        "halalNotes": "Sushi, sashimi, poke bowls, and Japanese appetizers. Seafood is halal-friendly.",
        "cuisine": "Sushi, Poke Bowls & Japanese",
        "mobileOrderId": 1032,
        "iconUrl": "/images/mobile-order/icon_location_19_18_129_1632331043265.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Gyotaku+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21597-PL"
    },
    {
        "id": "sprout",
        "name": "Sprout",
        "menuName": "Sprout",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Main Level (Floor 1)",
        "coordinates": [36.0008, -78.93922],
        "isHalalCertified": True,
        "halalNotes": "Everything here is vegan.",
        "cuisine": "Vegetarian & Vegan Specialties",
        "mobileOrderId": 242,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924817707.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Sprout+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21630-PL",
        "halalShort": "All vegan"
    },
    {
        "id": "the-devils-krafthouse",
        "name": "The Devil's Krafthouse",
        "menuName": "The Devil's Krafthouse",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Lower Level",
        "coordinates": [36.00055, -78.93975],
        "isHalalCertified": True,
        "halalNotes": "Duke last marked the chicken wings, BBQ chicken sandwich, flame grilled chicken, Southwest chicken cobb salad and beef patty halal here, in August 2026. Its menu isn't on NetNutrition anymore, so ask before you order.",
        "cuisine": "Campus Gastropub & Grill",
        "mobileOrderId": 1031,
        "iconUrl": "/images/mobile-order/icon_location_19_18_129_1632330819887.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Devils+Krafthouse+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21593-PL",
        "halalShort": "Halal options, ask there"
    },
    {
        "id": "its-thyme",
        "name": "It's Thyme",
        "menuName": "It's Thyme",
        "building": "Bryan Student Center",
        "buildingId": 96,
        "campus": "West",
        "floor": "Plaza Level",
        "coordinates": [36.00118, -78.94105],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Lemon Thyme Grilled Chicken and Caribbean Jerk Chicken halal.",
        "cuisine": "Mediterranean Bowls, Wraps & Hummus",
        "mobileOrderId": 1459,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1704385673480.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Its+Thyme+Bryan+Center+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10014-PL"
    },
    {
        "id": "gothic-grill",
        "name": "Gothic Grill",
        "menuName": "Gothic Grill",
        "building": "Bryan Student Center",
        "buildingId": 96,
        "campus": "West",
        "floor": "Plaza Level",
        "coordinates": [36.00098, -78.94112],
        "isHalalCertified": True,
        "halalNotes": "Duke last marked the grilled chicken breast and the beef patty halal here, in August 2026. Its menu isn't on NetNutrition anymore, so ask before you order.",
        "cuisine": "American Smashburgers & Shakes",
        "mobileOrderId": 1458,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1704385658448.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Gothic+Grill+Bryan+Center+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10013-PL",
        "halalShort": "Halal options, ask there"
    },
    {
        "id": "mcdonalds",
        "name": "McDonald's",
        "menuName": "McDonald's",
        "building": "Bryan Student Center",
        "buildingId": 96,
        "campus": "West",
        "floor": "Lower Level",
        "coordinates": [36.00108, -78.94125],
        "isHalalCertified": False,
        "halalNotes": "The meat isn't marked halal.",
        "cuisine": "Fast Food & Breakfast",
        "mobileOrderId": 172,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1585934781669.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=McDonalds+Bryan+Center+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10015-PL"
    },
    {
        "id": "beyu-blue",
        "name": "Beyu Blue Coffee",
        "menuName": "Beyu Blue Coffee",
        "building": "Bryan Student Center",
        "buildingId": 96,
        "campus": "West",
        "floor": "Plaza Level",
        "coordinates": [36.00085, -78.9414],
        "isHalalCertified": False,
        "halalNotes": "The coffee and tea are fine, but some of the breakfast sandwiches have bacon or sausage, and none of the meat is marked halal.",
        "cuisine": "Specialty Coffee, Tea & Pastries",
        "mobileOrderId": 232,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924368372.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Beyu+Blue+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10012-PL"
    },
    {
        "id": "marketplace",
        "name": "Marketplace",
        "menuName": "Marketplace",
        "building": "East Campus Union",
        "buildingId": 201,
        "campus": "East",
        "floor": "Main Dining Hall",
        "coordinates": [36.007598, -78.91394],
        "isHalalCertified": True,
        "halalNotes": "A dining hall where the halal dishes change through the day. Not all the meat is halal, so go by today’s menu.",
        "cuisine": "All-You-Care-to-Eat Dining Hall",
        "mobileOrderId": None,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924836000.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Marketplace+East+Campus+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=20-PL"
    },
    {
        "id": "trinity-cafe",
        "name": "Trinity Cafe",
        "menuName": "Trinity Cafe",
        "building": "East Campus Union",
        "buildingId": 201,
        "campus": "East",
        "floor": "Lower Level",
        "coordinates": [36.00745, -78.9138],
        "isHalalCertified": True,
        "halalNotes": "Mostly coffee, pastries and sandwiches. On some days Duke marks the personal pepperoni pizza halal. Check the other meats before you order.",
        "cuisine": "Coffeehouse, Bagels & Bakery",
        "mobileOrderId": 243,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924836000.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Trinity+Cafe+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=21-PL",
        "halalShort": "Halal pizza some days"
    },
    {
        "id": "saladalia-perk",
        "name": "Saladalia @ The Perk",
        "menuName": "Saladalia @ The Perk",
        "building": "Perkins Library",
        "buildingId": 392,
        "campus": "West",
        "floor": "First Floor",
        "coordinates": [36.002126, -78.93861],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Chicken Shawarma, Chicken Arugula Sandwich and Southwest Chicken Wrap halal.",
        "cuisine": "Mediterranean Cafe, Salads & Coffee",
        "mobileOrderId": 238,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1757693875654.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=The+Perk+Saladelia+Perkins+Library+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10022-PL"
    },
    {
        "id": "sanford-deli",
        "name": "Sanford Deli",
        "menuName": "Sanford Deli",
        "building": "Sanford School of Public Policy",
        "buildingId": 202,
        "campus": "West",
        "floor": "Ground Level",
        "coordinates": [35.99945, -78.94407],
        "isHalalCertified": True,
        "halalNotes": "Duke marks the Chicken Shawarma, Chicken Arugula Sandwich and Southwest Chicken Wrap halal.",
        "cuisine": "Deli Sandwiches, Salads & Soups",
        "mobileOrderId": 1411,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1757693875654.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Sanford+Deli+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=19-PL"
    },
    {
        "id": "zwelis-cafe",
        "name": "Zweli's Cafe at Duke Divinity",
        "menuName": "Zweli's Cafe at Duke Divinity",
        "building": "Divinity School",
        "buildingId": 335,
        "campus": "West",
        "floor": "Ground Refectory",
        "coordinates": [36.00198, -78.9395],
        "isHalalCertified": False,
        "halalNotes": "Afro-fusion cuisine, peri-peri chicken, spiced stews, and fair-trade coffee.",
        "cuisine": "Zimbabwean & Afro-Fusion Cuisine",
        "mobileOrderId": 1493,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1662996806081.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Zwelis+Cafe+Duke+Divinity",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=17-PL"
    },
    {
        "id": "twinnies",
        "name": "Twinnie's",
        "menuName": "Twinnie's",
        "building": "Fitzpatrick Center (CIEMAS)",
        "buildingId": 101,
        "campus": "West",
        "floor": "Main Level",
        "coordinates": [36.003319, -78.939754],
        "isHalalCertified": False,
        "halalNotes": "Irish pub-style cafe serving pressed paninis, hot soups, espresso, and craft beverages.",
        "cuisine": "Irish Pub-Style Cafe & Paninis",
        "mobileOrderId": None,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1585848973577.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Twinnies+Duke+University",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=10031-PL"
    },
    {
        "id": "cafe-duke-law",
        "name": "Cafe at Duke Law",
        "menuName": "Cafe at Duke Law",
        "building": "Duke Law School",
        "buildingId": 330,
        "campus": "West",
        "floor": "Third Floor (Star Commons)",
        "coordinates": [35.99969, -78.94516],
        "isHalalCertified": False,
        "halalNotes": "The coffee and vegetarian dishes are an option. None of the meat is marked halal.",
        "cuisine": "Sandwiches, Hot Entrees & Espresso",
        "mobileOrderId": 2095,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1756835590933.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Duke+Law+Cafe",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=16-PL"
    },
    {
        "id": "bella-union",
        "name": "Bella Union",
        "menuName": "Bella Union",
        "building": "Keohane Quad (McClendon Tower)",
        "buildingId": 184,
        "campus": "West",
        "floor": "Lower Level",
        "coordinates": [35.9993, -78.93715],
        "isHalalCertified": True,
        "halalNotes": "A coffee shop: coffee, tea, smoothies and baked goods, with no meat on the menu.",
        "cuisine": "Late-Night Coffee, Smoothies & Ice Cream",
        "mobileOrderId": 966,
        "iconUrl": "/images/mobile-order/icon_location_19_18_129_1610989976402.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Bella+Union+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=15-PL",
        "halalShort": "Coffee, no meat"
    },
    {
        "id": "pitchforks",
        "name": "Pitchfork's",
        "menuName": "Pitchfork's",
        "building": "Keohane Quad (McClendon Tower)",
        "buildingId": 184,
        "campus": "West",
        "floor": "Lower Level",
        "coordinates": [35.9993, -78.93707],
        "isHalalCertified": False,
        "halalNotes": "All-day breakfast diner, grilled tenders, quesadillas, and hearty sides.",
        "cuisine": "24/7 Style Grill & Breakfast",
        "mobileOrderId": 233,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924756817.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Pitchforks+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=18-PL"
    },
    {
        "id": "freeman-cafe",
        "name": "Freeman Cafe",
        "menuName": "Freeman Cafe",
        "building": "Freeman Center for Jewish Life",
        "buildingId": 129,
        "campus": "Central",
        "floor": "Main Dining Room",
        "coordinates": [36.00052, -78.92231],
        "isHalalCertified": False,
        "halalNotes": "Certified Kosher dining room serving rotating meat and dairy-free kosher dinners.",
        "cuisine": "Certified Kosher Dining",
        "mobileOrderId": 234,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924410229.jpg",
        "googleMapsUrl": "https://maps.google.com/?q=Freeman+Center+Duke",
        "dukeMapsUrl": "https://maps.duke.edu/?focus=14-PL"
    },
    {
        "id": "sub-central",
        "name": "Sub Central",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "coordinates": [36.00078, -78.93912],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Subs & Sandwiches",
        "mobileOrderId": 1410,
        "iconUrl": "/images/mobile-order/icon_location_19_18_127_1787589283292.jpg"
    },
    {
        "id": "panera",
        "name": "Panera Bread",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "floor": "Garden Level",
        "coordinates": [36.00063, -78.93957],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Soups, Salads & Sandwiches",
        "mobileOrderId": None,
        "iconUrl": None
    },
    {
        "id": "the-commons",
        "name": "The Commons",
        "building": "Brodhead Center (West Union)",
        "buildingId": 35,
        "campus": "West",
        "coordinates": [36.00068, -78.93967],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Sit-down Lunch & Dinner",
        "mobileOrderId": None,
        "iconUrl": None
    },
    {
        "id": "red-mango",
        "name": "Red Mango",
        "building": "Wilson Recreation Center",
        "buildingId": 9001,
        "campus": "West",
        "coordinates": [35.99739, -78.94138],
        "isHalalCertified": False,
        "halalNotes": "The smoothies, açaí bowls and yogurt are an option. None of the meat here is marked halal.",
        "cuisine": "Smoothies, Açaí Bowls & Flatbreads",
        "mobileOrderId": 147,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1594924777698.jpg"
    },
    {
        "id": "bseisu-coffee-bar",
        "name": "Bseisu Coffee Bar",
        "building": "Wilkinson Building",
        "buildingId": 9002,
        "campus": "West",
        "coordinates": [36.00346, -78.93816],
        "isHalalCertified": True,
        "halalNotes": "A coffee shop: coffee, smoothies, bagels and muffins, with no meat on the menu.",
        "cuisine": "Coffee, Smoothies & Pastries",
        "mobileOrderId": None,
        "iconUrl": None,
        "halalShort": "Coffee, no meat"
    },
    {
        "id": "gardens-cafe",
        "name": "Gardens Café",
        "building": "Duke Gardens",
        "buildingId": 9003,
        "campus": "Central",
        "coordinates": [36.00204, -78.93149],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Salads, Sandwiches & Coffee",
        "mobileOrderId": None,
        "iconUrl": None
    },
    {
        "id": "nasher-cafe",
        "name": "Nasher Cafe",
        "building": "Nasher Museum of Art",
        "buildingId": 9004,
        "campus": "Central",
        "coordinates": [35.99904, -78.92905],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Seasonal Sit-down Lunch",
        "mobileOrderId": None,
        "iconUrl": None
    },
    {
        "id": "cafe-300",
        "name": "Café 300",
        "building": "300 Swift",
        "buildingId": 9005,
        "campus": "Central",
        "coordinates": [36.00268, -78.92168],
        "isHalalCertified": False,
        "halalNotes": "None of the meat here is marked halal.",
        "cuisine": "Coffee, Wraps & All-day Breakfast",
        "mobileOrderId": 144,
        "iconUrl": "/images/mobile-order/icon_restaurant_19_18_129_1585848973577.jpg"
    }
]

def fetch_building_geometry(loc_id: str):
    """
    Executes GraphQL query to DukeMaps API for a given location ID.
    Returns parsed dictionary containing name, lat, long, and GeoJSON geometry.
    """
    query = """
    query GetLocation($id: String!) {
      location(byId: $id) {
        id
        bldgId
        nameDisplay
        lat
        long
        geojson {
          geometry {
            type
            coordinates
          }
        }
      }
    }
    """
    payload = json.dumps({"query": query, "variables": {"id": loc_id}}).encode("utf-8")
    req = urllib.request.Request(
        GRAPHQL_URL,
        data=payload,
        headers={"Content-Type": "application/json", "User-Agent": "DukeHalalMapScraper/1.0"}
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as res:
            res_data = json.loads(res.read().decode("utf-8"))
            loc = res_data.get("data", {}).get("location")
            if not loc:
                return None
            geom = loc.get("geojson", {}).get("geometry")
            if not geom:
                return None
            raw_coords = geom.get("coordinates")
            if isinstance(raw_coords, str):
                coords = json.loads(raw_coords)
            else:
                coords = raw_coords
            return {
                "id": loc.get("id"),
                "bldgId": loc.get("bldgId"),
                "name": loc.get("nameDisplay"),
                "lat": loc.get("lat"),
                "long": loc.get("long"),
                "geometryType": geom.get("type", "Polygon"),
                "coordinates": coords,
            }
    except Exception as e:
        print(f"Error requesting location {loc_id}: {e}", file=sys.stderr)
        return None

def build_feature_collection(buildings_cfg=BUILDINGS_CONFIG, venues=DINING_VENUES):
    """
    Fetches official GIS polygons for all configured buildings and
    merges them with associated dining venues.
    """
    features = []
    print(f"Querying DukeMaps GraphQL endpoint ({GRAPHQL_URL}) for {len(buildings_cfg)} campus buildings...")
    
    for cfg in buildings_cfg:
        bid = str(cfg["id"])
        data = fetch_building_geometry(bid)
        if not data:
            print(f"  [!] Missing geometry for building {bid} ({cfg['shortName']})")
            continue
        
        matching_venues = [v["id"] for v in venues if str(v.get("buildingId")) == bid]
        coords = data["coordinates"]
        vertex_count = len(coords[0]) if coords and len(coords) > 0 and isinstance(coords[0], list) else 0

        feature = {
            "type": "Feature",
            "id": bid,
            "properties": {
                "id": bid,
                "name": data["name"],
                "shortName": cfg["shortName"],
                "campus": cfg["campus"],
                "isFocus": cfg.get("isFocus", False),
                "isLandmark": cfg.get("isLandmark", False),
                "hasHalal": cfg.get("hasHalal", False),
                "fillColor": cfg["fillColor"],
                "strokeColor": cfg["strokeColor"],
                "fillOpacity": cfg.get("fillOpacity", 1.0),
                "strokeWidth": cfg.get("strokeWidth", 2.0),
                "center": [data["lat"], data["long"]],
                "venueIds": matching_venues,
            },
            "geometry": {
                "type": data["geometryType"],
                "coordinates": coords,
            }
        }
        features.append(feature)
        print(f"  ✓ {cfg['shortName']} (ID: {bid}) — {vertex_count} GIS vertices")

    return {
        "type": "FeatureCollection",
        "features": features
    }

def main():
    parser = argparse.ArgumentParser(
        description="DukeMaps GIS Building Footprint & Dining POI Scraper"
    )
    parser.add_argument(
        "--fetch-all",
        action="store_true",
        default=True,
        help="Fetch official GIS footprints for all Duke dining & landmark buildings (default: True)"
    )
    parser.add_argument(
        "--building-id",
        type=str,
        help="Fetch and inspect a single building by DukeMaps ID (e.g. 35 for Brodhead Center)"
    )
    parser.add_argument(
        "--output-buildings",
        type=str,
        default=os.path.join(DATA_DIR, "campus-buildings.json"),
        help="Path for campus-buildings.json export"
    )
    parser.add_argument(
        "--output-venues",
        type=str,
        default=os.path.join(DATA_DIR, "campus-dining-venues.json"),
        help="Path for campus-dining-venues.json export"
    )
    parser.add_argument(
        "--export-geojson",
        type=str,
        default=os.path.join(OUTPUTS_DIR, "campus_buildings.geojson"),
        help="Secondary path to save raw GeoJSON in outputs/ directory"
    )

    args = parser.parse_args()

    if args.building_id:
        print(f"Fetching building ID {args.building_id} from {GRAPHQL_URL}...")
        res = fetch_building_geometry(args.building_id)
        if res:
            print(json.dumps(res, indent=2))
        else:
            print("Failed to fetch building.")
        return

    # Execute full campus GIS scrape
    geojson_data = build_feature_collection(BUILDINGS_CONFIG, DINING_VENUES)

    # Ensure parent directories exist
    os.makedirs(os.path.dirname(args.output_buildings), exist_ok=True)
    os.makedirs(os.path.dirname(args.output_venues), exist_ok=True)
    os.makedirs(os.path.dirname(args.export_geojson), exist_ok=True)

    # Save campus-buildings.json
    with open(args.output_buildings, "w", encoding="utf-8") as f:
        json.dump(geojson_data, f, indent=2)
    print(f"\nSaved {len(geojson_data['features'])} buildings to {args.output_buildings}")

    # Save outputs/campus_buildings.geojson
    with open(args.export_geojson, "w", encoding="utf-8") as f:
        json.dump(geojson_data, f, indent=2)
    print(f"Saved {len(geojson_data['features'])} buildings to {args.export_geojson}")

    # Save campus-dining-venues.json
    with open(args.output_venues, "w", encoding="utf-8") as f:
        json.dump(DINING_VENUES, f, indent=2)
    print(f"Saved {len(DINING_VENUES)} dining venues to {args.output_venues}")
    print("\nDukeMaps GIS scrape completed successfully.")

if __name__ == "__main__":
    main()
