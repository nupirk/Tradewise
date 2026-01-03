<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // FastAPI integration settings
    'fastapi' => [
        'url' => env('FASTAPI_URL', 'http://127.0.0.1:8001'),
        'timeout' => env('FASTAPI_TIMEOUT', 30),
        'paper_trading' => env('PAPER_TRADING_ENABLED', false),
        // Path to the FastAPI price cache file. Can be overridden with env TRADING_BOT_FASTAPI_CACHE_FILE
        'cache_file' => env('TRADING_BOT_FASTAPI_CACHE_FILE', base_path('../FastAPI_Service/price_cache.json')),
    ],

];
