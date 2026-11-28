export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
export const date = d => new Date(d).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short'
});
export const stages = ['Awaiting approval', 'Awaiting assignment', 'Cutting', 'In stitching', 'Ready for trial', 'Ready for delivery', 'Delivered'];
