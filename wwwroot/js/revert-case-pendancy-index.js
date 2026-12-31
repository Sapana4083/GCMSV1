// @ts-nocheck
        var token = $('input[name="__RequestVerificationToken"]').val();

        function renumberRows() {
            $("#caseRows tr").each(function (idx) {
                $(this).find(".row-sno").text(idx + 1);
            });
        }

        function blankRow() {
            var row = $("#caseRows tr:first").clone();
            row.find("input[type=text], input[type=date]").val('');
            row.find(".row-check").prop("checked", false);
            return row;
        }

        $("#btnAddRow").click(function () {
            $("#caseRows").append(blankRow());
            renumberRows();
        });

        $("#btnDeleteRow").click(function () {
            $("#caseRows tr").each(function () {
                if ($(this).find(".row-check").is(":checked")) $(this).remove();
            });
            if ($("#caseRows tr").length === 0) {
                $("#caseRows").html(blankRow());
            }
            renumberRows();
        });

        $("#checkAllRows").on("change", function () {
            $(".row-check").prop("checked", this.checked);
        });

        $("#btnNew").click(function () {
            $("#MemberName, #HearingDate").val('');
            $("#errHearingDate").text('');
            $("#caseRows").html(blankRow());
            renumberRows();
        });

        // Hearing date badalte hi existing data load karo
        $("#HearingDate").on("change", function () {
            var hearingDate = $(this).val();
            if (!hearingDate) return;

            $.get('/RevertCasePendancy/GetByHearingDate', { hearingDate: hearingDate }, function (r) {
                if (!r.success || !r.data) return;

                $("#MemberName").val(r.data.memberName || '');

                var html = '';
                $.each(r.data.cases, function (i, c) {
                    html += '<tr>'
                        + '<td><input type="checkbox" class="row-check" /></td>'
                        + '<td class="row-sno">' + (i + 1) + '</td>'
                        + '<td><input type="text" class="form-control case-no-input" value="' + (c.caseNo || '') + '" /></td>'
                        + '<td><input type="text" class="form-control officer-name-input" value="' + (c.officerName || '') + '" /></td>'
                        + '<td><input type="date" class="form-control decision-date-input" value="' + (c.decisionDate ? c.decisionDate.slice(0, 10) : '') + '" /></td>'
                        + '<td><input type="text" class="form-control appellant-name-input" value="' + (c.appellantNamee || '') + '" /></td>'
                        + '</tr>';
                });

                if (html) $("#caseRows").html(html);
            });
        });

        $("#btnSubmit").click(function () {
            var hearingDate = $("#HearingDate").val();
            $("#errHearingDate").text('');

            if (!hearingDate) {
                $("#errHearingDate").text("Hearing Date is required");
                return;
            }

            var cases = [];
            $("#caseRows tr").each(function (idx) {
                var $row = $(this);
                var caseNo = $row.find(".case-no-input").val();
                if (!caseNo) return;

                cases.push({
                    serialNo: idx + 1,
                    caseNo: caseNo,
                    officerName: $row.find(".officer-name-input").val(),
                    decisionDate: $row.find(".decision-date-input").val() || null,
                    appellantNamee: $row.find(".appellant-name-input").val()
                });
            });

            if (cases.length === 0) {
                GCMS.alert("Please add at least one case row.");
                return;
            }

            $.ajax({
                url: '/RevertCasePendancy/Save',
                type: 'POST',
                contentType: 'application/json',
                headers: { RequestVerificationToken: token },
                data: JSON.stringify({
                    memberName: $("#MemberName").val() || null,
                    hearingDate: hearingDate,
                    cases: cases
                })
            }).done(function (r) {
                if (r.success) {
                    GCMS.alert(r.message);
                } else {
                    GCMS.alert(r.message);
                }
            }).fail(function () {
                GCMS.alert("Save Failed");
            });
        });
    