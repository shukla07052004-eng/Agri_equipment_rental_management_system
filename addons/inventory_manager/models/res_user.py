from odoo import models, fields

class ResUser(models.Model):
    _inherit = 'res.users'

    mobile_number = fields.Char(string="Mobile Number")
    business_name = fields.Char(string="Business Name")
    gst_number = fields.Char(string="GST Number")

  

