using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace InsuranceClaimAPI.Hubs
{
    public class KycHub : Hub
    {
        public async Task JoinCustomerGroup(string email)
        {
            if (!string.IsNullOrEmpty(email))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, email.Trim().ToLower());
            }
        }

        public async Task JoinAdminGroup()
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "Admins");
        }
    }
}
