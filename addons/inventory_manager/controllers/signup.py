from odoo.addons.auth_signup.controllers.main import AuthSignupHome
from odoo import _
from odoo.exceptions import UserError
from odoo.http import request


class CustomAuthSignupHome(AuthSignupHome):

    def get_auth_signup_qcontext(self):
        qcontext = super().get_auth_signup_qcontext()
        qcontext.update({
            'mobile_number': request.params.get('mobile_number'),
            'business_name': request.params.get('business_name'),
            'gst_number': request.params.get('gst_number'),
        })
        return qcontext

    def _prepare_signup_values(self, qcontext):
        values = super()._prepare_signup_values(qcontext)

        if not qcontext.get('token'):
            mobile_number = (qcontext.get('mobile_number') or '').strip()
            if not mobile_number:
                raise UserError(_("Mobile number is required."))

            values.update({
                'mobile_number': mobile_number,
                'business_name': (qcontext.get('business_name') or '').strip(),
                'gst_number': (qcontext.get('gst_number') or '').strip(),
            })

        return values
