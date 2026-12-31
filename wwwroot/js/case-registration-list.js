// @ts-nocheck

var token = $('input[name="__RequestVerificationToken"]').val();

function esc(v) {
    return String(v == null ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDate(v) {
    return v ? new Date(v).toLocaleDateString('en-GB') : '';
}

function fmtDateTime(v) {
    if (!v) return '';
    var d = new Date(v);
    return d.toLocaleDateString('en-GB') + ' ' +
        d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function field(label, value) {
    var v = (value === null || value === undefined || value === '') ? '-' : esc(value);
    return '<div class="col-md-4 mb-3">' +
        '<div class="text-muted small">' + esc(label) + '</div>' +
        '<div class="fw-semibold">' + v + '</div></div>';
}

function section(title, inner) {
    return '<h6 class="border-bottom border-2 pb-2 mb-3 mt-2 text-primary">' + esc(title) + '</h6>' +
        '<div class="row">' + inner + '</div>';
}

function renderDetails(d) {
    var html = '';

    html += section('Basic Details',
        field('Case Number', d.caseNumber) +
        field('Institution Date', d.institutionDate) +
        field('Is Impugned', d.isImpugned) +
        field('Date of Impugned Order', d.impugnedDate) +
        field('Order Issued By', d.orderIssuedBy) +
        field('Old Case Number', d.oldCaseNumber) +
        field('Case Type', d.caseType) +
        field('Case Subject', d.caseSubject) +
        field('Case Purpose', d.casePurpose) +
        field('Hearing Date', d.hearingDate) +
        field('Bench Type', d.benchType) +
        field('Linked Case Number', d.linkedCase));

    html += section('Appellant Details',
        field('Appellant Name', d.appellantName) +
        field('Designation', d.designation) +
        field('District', d.district) +
        field('Mobile Number', d.mobile) +
        field('Advocate', d.appellantAdvocate) +
        field('Advocate Email', d.appellantAdvocateEmail) +
        field('Advocate Mobile', d.appellantAdvocateMobile));

    html += section('Respondent Details',
        field('Department', d.respondentDepartment) +
        field('Advocate', d.respondentAdvocate) +
        field('Advocate Email', d.respondentAdvocateEmail) +
        field('Advocate Mobile', d.respondentAdvocateMobile));

    html += '<h6 class="border-bottom border-2 pb-2 mb-3 mt-2 text-primary">Private Party Details</h6>';

    if (d.privateParties && d.privateParties.length) {
        html += '<div class="table-responsive"><table class="table table-bordered table-sm">' +
            '<thead><tr><th width="60">S.no</th><th>Name</th><th>Designation</th><th>Private Advocate</th></tr></thead><tbody>';

        $.each(d.privateParties, function (i, p) {
            html += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' +
                esc(p.designation) + '</td><td>' + esc(p.advocate) + '</td></tr>';
        });

        html += '</tbody></table></div>';
    } else {
        html += '<div class="text-muted mb-3">No private party.</div>';
    }

    $('#caseDetailsBody').html(html);
}

$(document).on('click', '.case-no-link', function (e) {
    e.preventDefault();

    var id = $(this).data('id');

    $('#cdTitle').text('- ' + $(this).text());
    $('#caseDetailsBody').html(
        '<div class="text-center text-muted py-5"><span class="spinner-border spinner-border-sm me-2"></span>Loading...</div>');

    bootstrap.Modal.getOrCreateInstance(document.getElementById('caseDetailsModal')).show();

    $.getJSON('/CaseRegistration/GetCaseDetails', { id: id })
        .done(function (r) {
            if (!r || !r.success) {
                $('#caseDetailsBody').html('<div class="text-danger">' + esc((r && r.message) || 'Unable to load details.') + '</div>');
                return;
            }
            renderDetails(r.data);
        })
        .fail(function () {
            $('#caseDetailsBody').html('<div class="text-danger">Unable to load details.</div>');
        });
});

$(document).ready(function () {
    var COLS = ['S. No.', 'Case No', 'Institution Date', 'Case Type', 'Case Subject',
        'Case Purpose', 'Hearing Date', 'Bench Type', 'Created By', 'Modified Date', 'Action'];

    $('#tblCaseRegistration').DataTable({
        dom: 'lBfrtip',
        processing: true,
        serverSide: true,
        responsive: {
            details: {
                type: 'inline',
                target: 'td:first-child'
            }
        },
        autoWidth: false,
        pageLength: 10,
        lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
        paging: true,
        searching: true,
        ordering: false,
        info: true,

        createdRow: function (row) {
            $(row).find('td').each(function (i) {
                $(this).attr('data-label', COLS[i]);
            });
        },

        ajax: {
            url: '/CaseRegistration/GetCaseRegistrationListData',
            type: 'POST',
            data: function (d) {
                d.__RequestVerificationToken = token;
            }
        },

        columns: [
            {
                data: null,
                className: 'dtr-control text-nowrap',
                responsivePriority: 1,
                render: function (data, type, row, meta) {
                    return meta.row + meta.settings._iDisplayStart + 1;
                }
            },
            {
                data: 'mCaseNoo',
                responsivePriority: 2,
                render: function (data, type, row) {
                    if (type !== 'display') return data;
                    return '<a href="#" class="case-no-link fw-semibold" data-id="' + esc(row.recordId) +
                        '" title="Click to view details.">' + esc(data) + '</a>';
                }
            },
            { data: 'institutionDate', responsivePriority: 6, render: function (d) { return fmtDate(d); } },
            { data: 'caseType', responsivePriority: 5 },
            { data: 'caseSubject', responsivePriority: 3 },
            { data: 'casePurposeName', responsivePriority: 8 },
            { data: 'hearingDate', responsivePriority: 4, render: function (d) { return fmtDate(d); } },
            { data: 'benchType', responsivePriority: 9 },
            { data: 'createdBy', responsivePriority: 10 },
            { data: 'modifiedOn', responsivePriority: 11, render: function (d) { return fmtDateTime(d); } },
            {
                data: 'recordId',
                responsivePriority: 1,
                className: 'text-nowrap',
                render: function (data) {
                    return '<a href="/CaseRegistration/Index?id=' + data +
                        '" class="btn btn-default waves-effect waves-light" title="Click to edit record.">' +
                        '<i class="bi bi-pencil-square"></i></a>';
                }
            }
        ],

        buttons: [
            { extend: 'print', title: 'Case Registration List' },
            { extend: 'excelHtml5', title: 'Case Registration List' }
        ]
    });
});

$("#btnPrint").click(function () {
    window.print();
});

$("#btnExcel").click(function () {
    var table = document.getElementById("tblCaseRegistration");
    var url = 'data:application/vnd.ms-excel,' + encodeURIComponent(table.outerHTML);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'CaseRegistrationList.xls';
    a.click();
});

function setCardView(on) {
    $('#tblCaseRegistration').toggleClass('card-view', on);
    $('#btnCardView').toggleClass('active', on);
    try { localStorage.setItem('caseRegCardView', on ? '1' : '0'); } catch (e) { }
}

$('#btnCardView').on('click', function () {
    setCardView(!$('#tblCaseRegistration').hasClass('card-view'));
});

try { setCardView(localStorage.getItem('caseRegCardView') === '1'); } catch (e) { }
