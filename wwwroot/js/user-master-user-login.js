// @ts-nocheck
        $(function() {

            var currentUserId = 0;

            // ---------- Select2 ----------
            function initSelects($scope) {
                GCMS.initSelect2($scope);
            }

            initSelects($(document.body));

            // ---------- Password show/hide ----------
            $('[data-toggle-password]').on('click', function() {
                var $input = $('#' + $(this).data('toggle-password'));
                var hide = $input.attr('type') === 'text';
                $input.attr('type', hide ? 'password' : 'text');
                $(this).find('i').toggleClass('bi-eye-slash', hide).toggleClass('bi-eye', !hide);
            });

            // ---------- Grid add / delete row ----------
            function renumber($tbody) {
                $tbody.find('tr').each(function(i) {
                    $(this).children().eq(1).text(i + 1);
                });
            }

            $('[data-action="add-row"]').on('click', function() {
                var $tbody = $(this).closest('.mt-3').find('table tbody');
                var $tpl = $tbody.find('tr:first');

                // Clone se pehle Select2 hatao, warna clone toot jaata hai
                $tpl.find('select.select2-hidden-accessible').select2('destroy');

                var $row = $tpl.clone();
                $row.find('input').each(function() {
                    if (this.type === 'checkbox') this.checked = false; else this.value = '';
                });
                $row.find('select').val('');

                $tbody.append($row);
                initSelects($tpl);
                initSelects($row);
                renumber($tbody);
            });

            $('[data-action="delete-row"]').on('click', function() {
                var $tbody = $(this).closest('.mt-3').find('table tbody');

                $tbody.find('tr td:first-child input[type="checkbox"]:checked').each(function() {
                    if ($tbody.find('tr').length > 1) $(this).closest('tr').remove();
                });

                renumber($tbody);
            });

            // ---------- Submit (SP ek call me ek role + ek court leta hai, pehli row) ----------
            function num(v) {
                v = (v || '').toString().trim();
                return v ? parseInt(v, 10) : null;
            }

            $('#btnSubmit').on('click', function() { debugger

                var $roleRow = $('#userRolesBody tbody tr:first');
                var $courtRow = $('#accessibleCourtsBody tbody tr:first');
                var token = $('input[name="__RequestVerificationToken"]').val();

                var startDate = $roleRow.find('.assigned-from').val();
                var endDate = $roleRow.find('.assigned-to').val();

               

                var payload = {
                    axUsersId: currentUserId,
                    userName: $.trim($('#userName').val()),
                    password: $('#password').val(),
                    email: $.trim($('#email').val()),
                    userCat: $('#category').val(),
                    memName: $('#name').val(),
                    ssoId: $.trim($('#ssoId').val()),

                    userGroup: $roleRow.find('.role-select').val() || null,

                    startDate: startDate || null,
                    endDate: endDate || null,

                    deptName: num($courtRow.find('.court-dept').val()),
                    courtTypeId: num($courtRow.find('.court-type').val()),
                    courtName: num($courtRow.find('.court-office').val()),
                    isDefault: $courtRow.find('.court-default').is(':checked') ? 'T' : 'F'
                };

                if (!payload.userName) { GCMS.alert('User Name is required.'); return; }
                if (!payload.email) { GCMS.alert('E-Mail is required.'); return; }
                if (currentUserId === 0 && !$.trim(payload.password)) { GCMS.alert('Password is required.'); return; }
                if (!payload.userGroup || !payload.startDate) { GCMS.alert('Role and Assigned From are required.'); return; }
                if (!payload.deptName || !payload.courtTypeId || !payload.courtName) {
                    GCMS.alert('Department, Court Type and Court Office are required.');
                    return;
                }
                if (!token) { GCMS.alert('Anti-forgery token was not found. Please refresh the page.'); return; }

                $('#btnSubmit').prop('disabled', true);

                $.ajax({
                    url: '/UserMaster/SaveUserLogin',
                    type: 'POST',
                    contentType: 'application/json',
                    headers: { RequestVerificationToken: token },
                    data: JSON.stringify(payload),
                    success: function(r) {
                        GCMS.alert(r.message || (r.success ? 'Saved successfully.' : 'Save failed.'));
                        if (r.success) currentUserId = r.axUsersId;
                    },
                    error: function() {
                        GCMS.alert('Save failed due to a network or server error.');
                    },
                    complete: function() {
                        $('#btnSubmit').prop('disabled', false);
                    }
                });
            });
        });
    