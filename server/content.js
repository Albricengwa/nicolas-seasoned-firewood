'use strict';

const FAQS = [
  {
    q: 'What is seasoned firewood?',
    a: 'Seasoned firewood has been dried so much of its natural moisture has evaporated. Dry wood is easier to light, burns more efficiently and produces less smoke than green or unseasoned wood. Our firewood is split and seasoned for use in fireplaces, wood stoves and outdoor fires.'
  },
  {
    q: 'What is a full cord of firewood?',
    a: 'A full cord is 128 cubic feet of stacked firewood. A standard full cord is typically stacked 4 feet high, 4 feet deep and 8 feet long. It is not the same as a face cord, which is a shorter, single row of wood.'
  },
  {
    q: 'What is the difference between a quarter cord and a half cord?',
    a: 'A quarter cord is approximately 32 cubic feet — one quarter of a full cord. A half cord is approximately 64 cubic feet — half of a full cord. A half cord is twice the volume of a quarter cord.'
  },
  {
    q: 'How do I place an order?',
    a: 'Browse the firewood on this site, then tap “Order Now” or “Order on Messenger.” That opens a Facebook Messenger conversation with us. We’ll confirm the product, quantity, price, delivery availability and scheduling with you there.'
  },
  {
    q: 'Do you offer delivery?',
    a: 'Delivery is available by arrangement. Availability, delivery fees and scheduling depend on your location and the size of your order. Message us with your town or ZIP code and what you’d like to order, and we’ll confirm the details before your order is finalized.'
  },
  {
    q: 'How can I check delivery availability?',
    a: 'Tap any “Check Delivery Availability” or “Order on Messenger” button to open Messenger. Send us your location and the amount of firewood you need, and we’ll let you know whether delivery is available and what it would cost.'
  },
  {
    q: 'How do I contact you?',
    a: 'The fastest way to reach us is Facebook Messenger. Every order button on this site opens our Messenger conversation. You can also visit our Facebook business page.'
  },
  {
    q: 'How much firewood do I need?',
    a: 'It depends on how often you burn and what you burn in. A bundle is handy for a fire pit or a single evening. A quarter or half cord suits occasional fireplace or wood stove use, while a full cord is a good choice for regular burning through the season. Tell us how you burn and we’ll help you choose.'
  }
];

const BENEFITS = [
  {
    icon: 'flame',
    title: 'A hotter, cleaner burn',
    text: 'Seasoned wood has shed much of its moisture, so more of the heat goes into your room instead of boiling water out of the wood.'
  },
  {
    icon: 'smoke',
    title: 'Less smoke and creosote',
    text: 'Dry firewood burns more completely. That means less smoke, less sizzle and less creosote buildup in your chimney or stovepipe.'
  },
  {
    icon: 'match',
    title: 'Easier to light',
    text: 'Split, seasoned pieces catch more readily and keep burning — no fighting with damp logs when the house is cold.'
  },
  {
    icon: 'stack',
    title: 'Ready when you are',
    text: 'Our firewood is split and stacked ready to use, so you can spend less time preparing and more time enjoying the fire.'
  }
];

const ORDER_STEPS = [
  {
    number: '01',
    title: 'Browse our firewood',
    text: 'Look through the available bundles and cords, compare prices and volumes, and find the right amount for your fireplace, wood stove or fire pit.'
  },
  {
    number: '02',
    title: 'Contact us on Messenger',
    text: 'Tap “Order Now” on any product. You’ll go straight to our Facebook Messenger conversation, where we can talk through your order.'
  },
  {
    number: '03',
    title: 'Confirm your order',
    text: 'We’ll confirm quantity, price, delivery availability, delivery fees and scheduling with you on Messenger before anything is finalized.'
  }
];

const PHOTO_CREDITS = [
  {
    title: 'Stack of firewood',
    author: 'Mobius',
    license: 'Public domain',
    source: 'https://commons.wikimedia.org/wiki/File:Stack_of_firewood.jpg'
  },
  {
    title: 'Stacked firewood ready for winter in a rustic outdoor setting',
    author: 'Shixart1985',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source:
      'https://commons.wikimedia.org/wiki/File:Stacked_firewood_ready_for_winter_in_a_rustic_outdoor_setting.jpg'
  },
  {
    title: 'Hands stack firewood on a wooden table in a backyard',
    author: 'Shixart1985',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source:
      'https://commons.wikimedia.org/wiki/File:Hands_stack_firewood_on_a_wooden_table_in_a_backyard_with_logs_in_the_background_while_preparing_for_an_outdoor_fire.jpg'
  },
  {
    title: 'Wood logs stacked on the ground in a yard',
    author: 'Shixart1985',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source:
      'https://commons.wikimedia.org/wiki/File:Wood_logs_stacked_on_the_ground_in_a_yard_ready_for_use_in_winter_or_for_a_bonfire_event.jpg'
  },
  {
    title: 'Firewood bundles',
    author: 'MHM55',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Firewood_bundles-Gex-06.jpg'
  },
  {
    title: 'Wood fire in a brick fireplace, Quebec City',
    author: 'Wikimedia Commons contributor',
    license: 'CC0',
    source:
      'https://commons.wikimedia.org/wiki/File:Wood_fire_in_a_brick_fireplace,_Quebec_City.jpg'
  },
  {
    title: 'USDA Forest Service photo by Patrick Rappold',
    author: 'USDA Forest Service, Eastern Region',
    license: 'Public domain',
    source:
      'https://commons.wikimedia.org/wiki/File:20221103-FS-WI-PR-003_USDA_Forest_Service_photo_by_Patrick_Rappold.jpg'
  }
];

module.exports = { FAQS, BENEFITS, ORDER_STEPS, PHOTO_CREDITS };
