// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblDivision').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [{
                    responsivePriority: 1,
                    targets: 3
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Division Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Division Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblDivision");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'DivisionMaster.xls';

            a.click();

        });

        var DivisionModal = new bootstrap.Modal(
            document.getElementById('DivisionModal')
        );

        // ── Add Division ─────────────────────────────────────────
        $("#btnAddDivision").click(function() {
            $("#DivisionMastId").val('');
            $("#DivisionName").val('');
            $("#DivisionNameHindi").val('');
            $("#DivisionCode").val('');
            $("#errDivisionName").text('');
            $("#errDivisionCode").text('');
            $("#InActive").prop("checked", false);
            DivisionModal.show();
        });

        // ── Edit Division ────────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/Master/GetDivision',
                type: 'GET',
                data: {
                    id: id
                },
                success: function(data) {

                    console.log(data);

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#DivisionMastId").val(data.divisionMastId);
                    $("#DivisionName").val(data.divisionName);
                    $("#DivisionNameHindi").val(data.divisionNameHindi);
                    $("#DivisionCode").val(data.divisionCode);
                    $("#StateName").val(data.stateName);
                    $("#InActive").prop("checked", data.inActive === "T");
                    $("#errDivisionName").text('');
                    $("#errDivisionCode").text('');
                    $("#errCapital").text('');
                    DivisionModal.show();
                }
            });
        });

        // ── Save Division ────────────────────────────────────────
        $("#btnSave").click(function() {
            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errDivisionName").text('');
            $("#errDivisionCode").text('');

            if ($("#DivisionName").val().trim() === "") {
                $("#errDivisionName").text("Division Name is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/Master/SaveDivision',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    DivisionMastId: $("#DivisionMastId").val(),
                    DivisionName: $("#DivisionName").val(),
                    DivisionNameHindi: $("#DivisionNameHindi").val(),
                    DivisionCode: $("#DivisionCode").val(),
                    StateName: $("#StateName").val(),
                    Capital: $("#Capital").val(),
                    InActive: $("#InActive").is(":checked") ? "T" : "F"
                },
                success: function(r) {
                    if (r.success) {
                        DivisionModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

        // ── Delete Division ──────────────────────────────────────
        $(document).on("click", ".delete", function() {
            var id = $(this).data("id");

            GCMS.confirm("Are you sure want to delete?", function() {
                $.ajax({
                    url: '/Master/DeleteDivision',
                    type: 'POST',
                    data: {
                        id: id
                    },
                    success: function(r) {
                        if (r.success) {
                            location.reload();
                        }
                    },
                    error: function() {
                        GCMS.alert("Delete Failed");
                    }
                });
            });
        });


    