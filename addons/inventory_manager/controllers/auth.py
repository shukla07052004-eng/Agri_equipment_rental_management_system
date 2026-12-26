from odoo import http
from odoo.http import request


class BrightloopController(http.Controller):

    @http.route(
        '/brightloop',
        type='http',
        auth='public',
        website=True
    )
    def home(self):

        return request.render('inventory_manager.brightloop_home')