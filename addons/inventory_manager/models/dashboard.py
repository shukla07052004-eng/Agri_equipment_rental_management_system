from odoo import models, fields, api
from odoo.exceptions import ValidationError
import re

class Dashboard(models.Model):
    _name = 'inventory_manager.dashboard'
    _description = 'Dashboard'

    _name='parties'
    _order='party_name'

    party_name=fields.Char(
        string='Party Name',
        required=True,
        size=100
    ),
    part_type=fields.Selection(
        [
            ('customer','Customer'),
            ('supplier','Supplier'),
            ('distribution','Distribution'),
            ('retailer','Retailer'),
            ('wholesaler','Wholesaler')],
        string='Party Type',
        required=True
    ),
    gstin=fields.Char(
        string='GSTIN',
        required=True,
        size=15
    ),
    contact=fields.Integer(
        string='Mobile Number',
        required='True',
        size=12
    ),
    email=fields.Char(
        string='Email Id',
    )

    _sql_constraints = [
        (
            'party_name_unique',
            'UNIQUE(party_name)',
            'Party name must be unique.'
        ),
        (
            'gstin_unique',
            'UNIQUE(gstin)',
            'GSTIN must be unique.'
        ),
        (
            'contact_unique',
            'UNIQUE(contact_number)',
            'Contact number must be unique.'
        ),
        (
            'email_unique',
            'UNIQUE(email)',
            'Email must be unique.'
        ),

    ]

    @api.constrains('gstin')
    def _check_gstin(self):
        pattern = r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'
        for record in self:
            if record.gstin and not re.fullmatch(pattern, record.gstin):
                raise ValidationError('Invalid GSTIN format.')

    @api.constrains('contact_number')
    def _check_contact(self):
        for record in self:
            if record.contact_number and not re.fullmatch(
                r'[6-9][0-9]{9}', record.contact_number
            ):
                raise ValidationError('Enter a valid 10-digit mobile number.')




