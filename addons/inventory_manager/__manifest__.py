{
    'name': 'Inventory Manager',
    'version': '1.0',
    'depends': [
        'base', 
        'web',
        'website',
        'portal',
        'auth_signup',
        'mail'
    ],
    'data': [
        'security/ir.model.access.csv',
        'views/auth_templates.xml',
        'views/signup_template.xml',
    ],
    'assets': {
        'web.assets_backend': [
            'inventory_manager/static/src/**/*.js',
            'inventory_manager/static/src/**/*.xml',
            'inventory_manager/static/src/**/*.scss',
        ],
        'web.assets_frontend': [
            'inventory_manager/static/src/scss/auth.scss',
        ],
    },
    'installable': True,
    'application': True,
}